package com.tillmidnight.api.web;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.tillmidnight.api.story.StoryLoader;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

// Start the app.
@SpringBootTest
// Set up MockMvc.
@AutoConfigureMockMvc
// Tests for the game API. Uses a real PostgreSQL.
class GameApiTest {

    // A short path that dies on the stairs: 6 cards.
    private static final String STAIRS = "\"RIGHT\",\"RIGHT\",\"LEFT\",\"LEFT\",\"RIGHT\",\"LEFT\",\"LEFT\"";

    // Spring passes MockMvc in.
    @Autowired
    private MockMvc mockMvc;

    // For clearing the table.
    @Autowired
    private JdbcClient jdbc;

    // Every test starts with a clean table.
    @BeforeEach
    void cleanTable() {
        // Delete every row.
        jdbc.sql("TRUNCATE runs").update();
    }

    @Test
    // The story must come in three languages.
    void returnsAChapterInThreeLanguages() throws Exception {
        // Send the request.
        mockMvc.perform(get("/stories/first-day"))
                // 200 OK.
                .andExpect(status().isOk())
                // English title.
                .andExpect(jsonPath("$.title.en").value("The First Day"))
                // Turkish title.
                .andExpect(jsonPath("$.title.tr").value("İlk Gün"))
                // Polish title.
                .andExpect(jsonPath("$.title.pl").value("Pierwszy dzień"));
    }

    @Test
    // The chapter list must come in order, without the rules.
    void listsChaptersInOrder() throws Exception {
        // Send the request.
        mockMvc.perform(get("/stories"))
                // 200 OK.
                .andExpect(status().isOk())
                // The first chapter.
                .andExpect(jsonPath("$[0].id").value("first-day"))
                // Deaths are listed, survivals are not.
                .andExpect(jsonPath("$[0].deaths.length()").value(20))
                // The rules are not in this list.
                .andExpect(jsonPath("$[0].cards").doesNotExist());
    }

    @Test
    // A chapter that does not exist must return 404.
    void returnsNotFoundForAnUnknownChapter() throws Exception {
        // Send the request.
        mockMvc.perform(get("/stories/nope")).andExpect(status().isNotFound());
    }

    @Test
    // The server must work out the result from the choices and save it.
    void calculatesAndSavesARun() throws Exception {
        // Send the run.
        run(UUID.randomUUID(), UUID.randomUUID(), STAIRS)
                // 200 OK.
                .andExpect(status().isOk())
                // The right ending.
                .andExpect(jsonPath("$.endingId").value("stairs"))
                // Lost.
                .andExpect(jsonPath("$.won").value(false))
                // One run saved.
                .andExpect(jsonPath("$.stats.runs").value(1))
                // One player reached this ending.
                .andExpect(jsonPath("$.stats.sameEnding").value(1));
    }

    @Test
    // If the same run arrives again, it must not be counted twice.
    void countsARetriedRunOnce() throws Exception {
        // The run's id.
        UUID runId = UUID.randomUUID();
        // The player.
        UUID player = UUID.randomUUID();

        // Send it twice.
        run(runId, player, STAIRS);
        // After the second, there must still be one run.
        run(runId, player, STAIRS).andExpect(jsonPath("$.stats.runs").value(1));
    }

    @Test
    // Stats must tell players and endings apart.
    void separatesPlayersAndEndings() throws Exception {
        // Two runs from the same player.
        UUID player = UUID.randomUUID();
        run(UUID.randomUUID(), player, STAIRS);
        run(UUID.randomUUID(), player, STAIRS);
        // Another ending from another player: the truck.
        run(UUID.randomUUID(), UUID.randomUUID(), "\"RIGHT\",\"LEFT\",\"RIGHT\"")
                .andExpect(jsonPath("$.endingId").value("horn"))
                // Three runs.
                .andExpect(jsonPath("$.stats.runs").value(3))
                // Two players.
                .andExpect(jsonPath("$.stats.players").value(2))
                // One run to this ending.
                .andExpect(jsonPath("$.stats.sameEnding").value(1));
    }

    @Test
    // An unfinished run and a missing story must be rejected.
    void rejectsInvalidRequests() throws Exception {
        // Unfinished run: 400.
        run(UUID.randomUUID(), UUID.randomUUID(), "\"LEFT\"")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Run is not finished"));
        // Missing story: 404.
        mockMvc.perform(post("/runs").contentType(MediaType.APPLICATION_JSON).content("{\"storyId\":\"nope\"}"))
                .andExpect(status().isNotFound());
    }

    @Test
    // A run played on an old version must not be replayed with the new rules.
    void rejectsARunFromAnOldVersion() throws Exception {
        // Send it with a wrong version.
        send(UUID.randomUUID(), UUID.randomUUID(), STAIRS, "old-version").andExpect(status().isConflict());
        // No row may be saved.
        assertEquals(0, jdbc.sql("SELECT COUNT(*) FROM runs").query(Integer.class).single());
    }

    @Test
    // A run must be saved with the version it was played on.
    void savesTheStoryVersion() throws Exception {
        // Send the run.
        run(UUID.randomUUID(), UUID.randomUUID(), STAIRS).andExpect(status().isOk());
        // The version must be written.
        assertEquals(version(), jdbc.sql("SELECT story_version FROM runs").query(String.class).single());
    }

    // Helper: sends POST /runs with the story's current version.
    private ResultActions run(UUID runId, UUID player, String choices) throws Exception {
        // Use the current version.
        return send(runId, player, choices, version());
    }

    // Helper: the story's current version.
    private String version() {
        // Read it from the folder and compute it.
        return StoryLoader.loadChapter("first-day").version();
    }

    // Helper: sends a POST /runs request.
    private ResultActions send(UUID runId, UUID player, String choices, String version) throws Exception {
        // Send a request with a JSON body.
        return mockMvc.perform(post("/runs").contentType(MediaType.APPLICATION_JSON).content("""
                {"storyId": "first-day", "storyVersion": "%s", "runId": "%s", "playerId": "%s", "choices": [%s]}
                """.formatted(version, runId, player, choices)));
    }

    // A card's photo comes as JPEG; a request that tries to leave the folder finds nothing.
    @Test
    void servesCardImagesSafely() throws Exception {
        mockMvc.perform(get("/stories/first-day/images/bus.jpg"))
                .andExpect(status().isOk())
                .andExpect(content().contentType("image/jpeg"));
        mockMvc.perform(get("/stories/first-day/images/..%2Fstory.json")).andExpect(status().isNotFound());
        mockMvc.perform(get("/stories/first-day/images/ghost.jpg")).andExpect(status().isNotFound());
    }
}
