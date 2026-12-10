package com.tillmidnight.api.story;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Consumer;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.JsonNodeFactory;
import tools.jackson.databind.node.ObjectNode;

// Merges the rules file (story.json) and the language files (en.json...) into one story.
// Every text in the result looks like {"en": "...", "tr": "...", "pl": "..."}.
// A missing language is not an error here, because StoryValidator reports them all in one list.
final class StoryMerger {

    // Makes empty JSON nodes.
    private static final JsonNodeFactory NODES = JsonNodeFactory.instance;

    // Language -> that language's text tree.
    private final Map<String, JsonNode> texts;
    // Language -> paths of texts used. Finds leftover texts at the end.
    private final Map<String, Set<String>> used = new HashMap<>();

    // Only merge creates an instance.
    private StoryMerger(Map<String, JsonNode> texts) {
        // Keep the texts.
        this.texts = texts;
        // An empty set for each language.
        texts.keySet().forEach(language -> used.put(language, new HashSet<>()));
    }

    // Returns the merged story. Throws if any text is unused.
    static ObjectNode merge(JsonNode rules, Map<String, JsonNode> texts) {
        // Make the working instance.
        StoryMerger merger = new StoryMerger(texts);
        // Work on a copy of the rules.
        ObjectNode story = (ObjectNode) rules.deepCopy();
        // Title and wake line.
        merger.addText(story, "title", "/title");
        merger.addText(story, "wake", "/wake");
        // Vision lines.
        story.set("vision", merger.visionLines());
        // Meters, cards and endings.
        each(story, "meters", merger::addMeterTexts);
        each(story, "cards", card -> merger.addCardTexts(card, "/cards/" + id(card)));
        each(story, "endings", merger::addEndingTexts);
        // A text with no match in the story means a mistyped id.
        merger.failOnUnusedTexts(id(story));
        // Return the result.
        return story;
    }

    // A meter's name.
    private void addMeterTexts(ObjectNode meter) {
        addText(meter, "label", "/meters/" + id(meter));
    }

    // The texts of a card and its two choices.
    private void addCardTexts(ObjectNode card, String path) {
        // Speaker and text.
        addText(card, "who", path + "/who");
        addText(card, "text", path + "/text");
        // Texts that depend on state match in order.
        addIndexedTexts(card, "variants", path + "/variants");
        // The two choices.
        for (String side : List.of("left", "right")) {
            // Skip a missing choice. The missing side is reported as an unused text.
            if (!(card.get(side) instanceof ObjectNode choice)) {
                continue;
            }
            // The choice label.
            addText(choice, "label", path + "/" + side + "/label");
            // The choice's result, only on some choices.
            addText(choice, "after", path + "/" + side + "/after");
            // Result texts that change with earlier choices.
            addIndexedTexts(choice, "variants", path + "/" + side + "/variants");
            // The past-tense sentence in the death chain.
            addText(choice, "past", path + "/" + side + "/past");
        }
    }

    // An ending's texts.
    private void addEndingTexts(ObjectNode ending) {
        // Where the texts are in the language file.
        String path = "/endings/" + id(ending);
        // Title, text and clue.
        addText(ending, "title", path + "/title");
        addText(ending, "text", path + "/text");
        addText(ending, "hint", path + "/hint");
        // The death line shown when Mind is low.
        addText(ending, "omen", path + "/omen");
    }

    // Adds its text to each item in a list, in order.
    private void addIndexedTexts(ObjectNode parent, String field, String path) {
        // No list, nothing to do.
        JsonNode items = parent.get(field);
        if (items == null) {
            return;
        }
        // Go through the items in order.
        for (int i = 0; i < items.size(); i++) {
            addText((ObjectNode) items.get(i), "text", path + "/" + i);
        }
    }

    // Vision lines are not in the rules file; their count comes from the language files.
    private ArrayNode visionLines() {
        // Find the longest list. A shorter language is reported as missing text.
        int count = texts.values().stream().mapToInt(text -> text.path("vision").size()).max().orElse(0);
        // The lines.
        ArrayNode lines = NODES.arrayNode();
        // Collect each line from the languages.
        for (int i = 0; i < count; i++) {
            lines.add(textObject("/vision/" + i));
        }
        // Return the list.
        return lines;
    }

    // Adds a text object to a field. If no language has it, the field is not added.
    private void addText(ObjectNode target, String field, String path) {
        // Collect the text from the languages.
        ObjectNode text = textObject(path);
        // Add it if not empty.
        if (!text.isEmpty()) {
            target.set(field, text);
        }
    }

    // Collects the text at a path from every language: {"en": "...", "tr": "..."}.
    private ObjectNode textObject(String path) {
        // Empty object.
        ObjectNode text = NODES.objectNode();
        // Go through the languages.
        texts.forEach((language, tree) -> {
            // Find the text.
            JsonNode value = tree.at(path);
            // If it exists, add it and mark it used.
            if (value.isString()) {
                text.set(language, value);
                used.get(language).add(path);
            }
        });
        // Return the object.
        return text;
    }

    // Stops if a language file has unused texts.
    private void failOnUnusedTexts(String storyId) {
        // Leftovers found.
        List<String> unused = new ArrayList<>();
        // Go through the languages.
        texts.forEach((language, tree) -> collectUnused(tree, "", language, unused));
        // With leftovers the story does not load.
        if (!unused.isEmpty()) {
            throw new IllegalArgumentException("Story " + storyId + " has unused texts: " + unused);
        }
    }

    // Walks the text tree and collects unused paths.
    private void collectUnused(JsonNode node, String path, String language, List<String> unused) {
        // A leaf node is a text.
        if (node.isString()) {
            if (!used.get(language).contains(path)) {
                unused.add(language + path);
            }
        } else if (node.isArray()) {
            // Walk list items in order.
            for (int i = 0; i < node.size(); i++) {
                collectUnused(node.get(i), path + "/" + i, language, unused);
            }
        } else {
            // Walk object fields.
            for (Map.Entry<String, JsonNode> entry : node.properties()) {
                collectUnused(entry.getValue(), path + "/" + entry.getKey(), language, unused);
            }
        }
    }

    // Runs an action on each object in a list.
    private static void each(ObjectNode story, String field, Consumer<ObjectNode> action) {
        // Go through the list's items.
        story.path(field).forEach(item -> action.accept((ObjectNode) item));
    }

    // The node's id.
    private static String id(JsonNode node) {
        // Return the id field as text.
        return node.path("id").asString();
    }
}
