package com.tillmidnight.api.story;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;

// Reads chapter folders and turns them into Story objects.
// See docs/story-format.md for the folder layout.
public final class StoryLoader {

    // Fail on unknown fields: a typo by the AI or by us must not pass silently.
    private static final JsonMapper MAPPER = JsonMapper.builder()
            .enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
            .build();

    // The folder the story files are packed into.
    private static final String ROOT = "stories/";

    // No instances: every method is static.
    private StoryLoader() {}

    // The chapter ids in chapters.json, in play order.
    public static List<String> chapterIds() {
        // Read the file and collect the ids.
        return readTree(ROOT + "chapters.json").path("chapters").valueStream().map(JsonNode::asString).toList();
    }

    // Reads a chapter's rules and languages and merges them into one story.
    public static Story loadChapter(String id) {
        // The chapter's folder.
        String folder = ROOT + id + "/";
        // Language -> text tree.
        Map<String, JsonNode> texts = new LinkedHashMap<>();
        // Read each language's file.
        for (String language : StoryValidator.LANGUAGES) {
            texts.put(language, readTree(folder + language + ".json"));
        }
        // Read the rules.
        JsonNode rules = readTree(folder + "story.json");
        // The id must match the folder name, otherwise runs are saved to the wrong chapter.
        if (!id.equals(rules.path("id").asString())) {
            throw new IllegalArgumentException("Chapter folder " + id + " has a different id in story.json");
        }
        // Merge.
        Story story = build(rules, texts);
        // Every photo named must really exist, otherwise the game shows an empty frame.
        for (Story.Card card : story.cards()) {
            if (card.image() != null && StoryLoader.class.getClassLoader().getResource(folder + "images/" + card.image()) == null) {
                throw new IllegalArgumentException("Card " + card.id() + ": image not found: " + card.image());
            }
        }
        return story;
    }

    // Reads a chapter's photo. Empty if the chapter or file does not exist.
    public static Optional<byte[]> readImage(String chapterId, String file) {
        // The file name may only hold letters, digits and dashes, so it cannot reach another folder.
        if (!chapterId.matches("[a-z0-9-]+") || !file.matches("[a-z0-9-]+\\.jpg")) {
            return Optional.empty();
        }
        // try (...): closes the file when done.
        try (InputStream in = StoryLoader.class.getClassLoader().getResourceAsStream(ROOT + chapterId + "/images/" + file)) {
            return in == null ? Optional.empty() : Optional.of(in.readAllBytes());
        } catch (IOException exception) {
            throw new UncheckedIOException(exception);
        }
    }

    // Reads the {"rules": {...}, "texts": {"en": {...}}} package that comes from Python.
    public static Pack parsePack(String json) {
        // Read the package.
        JsonNode pack = MAPPER.readTree(json);
        // Language -> text tree.
        Map<String, JsonNode> texts = new LinkedHashMap<>();
        // Go through the package's languages.
        pack.path("texts").properties().forEach(entry -> texts.put(entry.getKey(), entry.getValue()));
        // There must be at least one language.
        if (!pack.path("rules").isObject() || texts.isEmpty()) {
            throw new IllegalArgumentException("Pack needs rules and at least one language in texts");
        }
        // Return the story and the languages.
        return new Pack(build(pack.get("rules"), texts), List.copyOf(texts.keySet()));
    }

    // A package that was read: the story and its languages.
    public record Pack(Story story, List<String> languages) {}

    // Merges rules and languages into a Story.
    private static Story build(JsonNode rules, Map<String, JsonNode> texts) {
        // Merge.
        ObjectNode merged = StoryMerger.merge(rules, texts);
        // Add the version.
        merged.put("version", versionOf(rules));
        // Turn it into an object.
        return MAPPER.treeToValue(merged, Story.class);
    }

    // First 12 characters of the SHA-256 of the rules. A hand-written version number gets forgotten; this cannot.
    private static String versionOf(JsonNode rules) {
        try {
            // Compute the digest.
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(MAPPER.writeValueAsBytes(rules));
            // Turn it into hex and shorten it.
            return HexFormat.of().formatHex(digest).substring(0, 12);
        } catch (NoSuchAlgorithmException exception) {
            // Every Java has SHA-256, so this is never reached.
            throw new IllegalStateException(exception);
        }
    }

    // Reads a JSON file packed into the project.
    private static JsonNode readTree(String path) {
        // try (...): closes the file when done.
        try (InputStream in = StoryLoader.class.getClassLoader().getResourceAsStream(path)) {
            // If the file is missing, stop with a clear error.
            if (in == null) {
                throw new IllegalArgumentException("Story file not found: " + path);
            }
            // Read the file.
            return MAPPER.readTree(in);
        } catch (IOException exception) {
            // Wrap the error in a type that does not change the method signature.
            throw new UncheckedIOException(exception);
        }
    }
}
