package com.tillmidnight.api.web;

import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;

import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

// Start the app.
@SpringBootTest
// Set up MockMvc.
@AutoConfigureMockMvc
// Tests for the story check. Breaks a sound story and checks that it is caught.
class InternalApiTest {

    // Spring passes MockMvc in.
    @Autowired
    private MockMvc mockMvc;

    @Test
    // A sound story must pass.
    void acceptsTheStory() throws Exception {
        // Send the story.
        validate(pack())
                // Valid.
                .andExpect(jsonPath("$.valid").value(true))
                // The analysis must come back.
                .andExpect(jsonPath("$.analysis.survivalPercent").isNumber());
    }

    @Test
    // Broken JSON must return an explanation.
    void reportsBrokenJson() throws Exception {
        // Half a JSON.
        validate("{ not json").andExpect(jsonPath("$.valid").value(false));
    }

    @Test
    // A missing translation must be caught.
    void reportsAMissingTranslation() throws Exception {
        // Delete the Polish title.
        validate(pack().replace("\"Pierwszy dzień\"", "\"\""))
                // An error message must come back.
                .andExpect(jsonPath("$.errors", hasItem("title: missing language pl")));
    }

    @Test
    // A choice leading to an ending that does not exist must be caught.
    void reportsAnUnknownEnding() throws Exception {
        // Break the death ending.
        validate(pack().replace("\"ending\": \"balcony\"", "\"ending\": \"ghost\""))
                // An error message must come back.
                .andExpect(jsonPath("$.errors", hasItem("Card locked left: unknown ending ghost")));
    }

    @Test
    // Before translation, an English-only draft must be able to pass.
    void acceptsADraftWithOneLanguage() throws Exception {
        // Send only English.
        validate("{\"rules\":%s,\"texts\":{\"en\":%s}}".formatted(file("story"), file("en")))
                // Valid.
                .andExpect(jsonPath("$.valid").value(true));
    }

    @Test
    // A text no card uses means a mistyped id.
    void reportsAnUnusedText() throws Exception {
        // Break the card id.
        validate(pack().replace("\"bus\": {", "\"buss\": {"))
                // Invalid.
                .andExpect(jsonPath("$.valid").value(false));
    }

    @Test
    // A broken structure written by the AI must not crash the server; it must come back as a report.
    void reportsACardWithoutAChoiceInsteadOfCrashing() throws Exception {
        // A one-card package with no left side.
        String rules = "{\"id\":\"x\",\"start\":{},\"meters\":[],\"endings\":[],"
                + "\"cards\":[{\"id\":\"a\",\"right\":{}}]}";
        String english = "{\"cards\":{\"a\":{\"left\":{\"label\":\"Go\"},\"right\":{\"label\":\"Stay\"}}}}";
        // Send the request.
        validate("{\"rules\":%s,\"texts\":{\"en\":%s}}".formatted(rules, english))
                // 200 and invalid.
                .andExpect(jsonPath("$.valid").value(false));
    }

    // Helper: gives the whole chapter as a package.
    private String pack() throws Exception {
        // Rules and three languages.
        return "{\"rules\":%s,\"texts\":{\"en\":%s,\"tr\":%s,\"pl\":%s}}"
                .formatted(file("story"), file("en"), file("tr"), file("pl"));
    }

    // Helper: reads a file from the chapter folder.
    private String file(String name) throws Exception {
        // Read it as UTF-8.
        return new ClassPathResource("stories/first-day/" + name + ".json").getContentAsString(StandardCharsets.UTF_8);
    }

    // Helper: sends a POST /internal/validate request.
    private ResultActions validate(String json) throws Exception {
        // Send a request with a JSON body.
        return mockMvc.perform(post("/internal/validate").contentType(MediaType.APPLICATION_JSON).content(json));
    }
}
