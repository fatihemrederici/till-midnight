package com.tillmidnight.api.web;

import com.tillmidnight.api.run.RunRepository;
import com.tillmidnight.api.run.SavedRun;
import com.tillmidnight.api.story.Story;
import com.tillmidnight.api.story.StoryCatalog;
import com.tillmidnight.api.story.StoryEngine;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

// The API addresses the player uses.
@RestController
public class GameController {

    // Holds the stories.
    private final StoryCatalog catalog;
    // The engine.
    private final StoryEngine engine;
    // The run store.
    private final RunRepository runs;

    // Spring passes in what is needed. This is called dependency injection.
    public GameController(StoryCatalog catalog, StoryEngine engine, RunRepository runs) {
        this.catalog = catalog;
        this.engine = engine;
        this.runs = runs;
    }

    // GET /stories: the chapter list.
    @GetMapping("/stories")
    public List<StorySummary> stories() {
        // Take each chapter's name and deaths.
        return catalog.all().stream()
                .map(story -> new StorySummary(
                        story.id(),
                        story.title(),
                        story.deaths()))
                .toList();
    }

    // GET /stories/{id}: a whole chapter. The rules go too, so swipes react instantly;
    // this is a single-player story, so that is acceptable, and the result is still checked on the server.
    @GetMapping("/stories/{id}")
    public Story story(@PathVariable String id) {
        // Find the chapter.
        Story story = catalog.findById(id);
        // 404 if missing.
        if (story == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Story not found");
        }
        // Return the chapter.
        return story;
    }

    // POST /runs: checks a finished run and saves it.
    @PostMapping("/runs")
    public RunResponse run(@RequestBody RunRequest request) {
        // Find the story.
        Story story = catalog.findById(request.storyId());
        // 404 if missing.
        if (story == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Story not found");
        }
        // If the player played an old version, replaying the choices with new rules would give a wrong result.
        if (!story.version().equals(request.storyVersion())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Story has changed");
        }
        // Ids and choices are required.
        if (request.runId() == null || request.playerId() == null || request.choices() == null) {
            throw new IllegalArgumentException("runId, playerId and choices are required");
        }

        // Replay the choices in the engine. We trust this, not the browser's result.
        StoryEngine.Result result = engine.play(story, request.choices());
        // Save the run.
        runs.save(new SavedRun(
                request.runId(),
                request.playerId(),
                story.id(),
                story.version(),
                result.endingId(),
                result.won(),
                result.cardsPlayed()));
        // Return the result and the stats.
        return new RunResponse(result.endingId(), result.won(), runs.stats(story.id(), result.endingId()));
    }
}
