package com.tillmidnight.api.story;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.LinkedHashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

// Merging the rules with the language files.
class StoryMergerTest {

    // JSON reader.
    private static final JsonMapper JSON = JsonMapper.builder().build();
    // The smallest rules file.
    private static final String RULES = "{\"id\":\"mini\",\"meters\":[{\"id\":\"mind\"}]}";

    @Test
    // Texts at the same place must merge by language.
    void combinesLanguagesIntoOneText() {
        // Two languages.
        JsonNode story = StoryMerger.merge(JSON.readTree(RULES), texts(
                "{\"title\":\"Hello\",\"meters\":{\"mind\":\"Mind\"}}",
                "{\"title\":\"Merhaba\",\"meters\":{\"mind\":\"Akıl\"}}"));

        // The title in two languages.
        assertEquals("Merhaba", story.at("/title/tr").asString());
        // The meter label matches the order in the rules.
        assertEquals("Akıl", story.at("/meters/0/label/tr").asString());
    }

    @Test
    // A choice's state-dependent result text must match its order in the rules.
    void combinesChoiceVariants() {
        // A one-card chapter with a variant on its right choice.
        String rules = "{\"id\":\"mini\",\"cards\":[{\"id\":\"road\",\"right\":{\"variants\":[{\"when\":{\"emily\":true}}]}}]}";
        JsonNode story = StoryMerger.merge(JSON.readTree(rules), texts(
                "{\"cards\":{\"road\":{\"right\":{\"variants\":[\"Emily pulls you back.\"]}}}}",
                "{\"cards\":{\"road\":{\"right\":{\"variants\":[\"Emily seni çekiyor.\"]}}}}"));

        // The variant's text in two languages.
        assertEquals("Emily seni çekiyor.", story.at("/cards/0/right/variants/0/text/tr").asString());
    }

    @Test
    // A missing language is not an error here; it goes to the validator's list.
    void leavesMissingTextsForTheValidator() {
        // No Turkish title.
        JsonNode story = StoryMerger.merge(JSON.readTree(RULES), texts("{\"title\":\"Hello\"}", "{}"));

        // Only English should come back.
        assertTrue(story.at("/title/tr").isMissingNode());
    }

    @Test
    // The text of a mistyped id must not vanish silently.
    void rejectsTextsThatNothingUses() {
        // A meter that does not exist.
        IllegalArgumentException error = assertThrows(IllegalArgumentException.class, () -> StoryMerger.merge(
                JSON.readTree(RULES), texts("{\"meters\":{\"ghost\":\"Ghost\"}}", "{}")));

        // The message must name the language and the place.
        assertTrue(error.getMessage().contains("en/meters/ghost"));
    }

    // Helper: English and Turkish text trees.
    private Map<String, JsonNode> texts(String english, String turkish) {
        // An ordered map.
        Map<String, JsonNode> texts = new LinkedHashMap<>();
        // English.
        texts.put("en", JSON.readTree(english));
        // Turkish.
        texts.put("tr", JSON.readTree(turkish));
        // Return the map.
        return texts;
    }
}
