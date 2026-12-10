package com.tillmidnight.api.story;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;

// Holds every chapter of the game. Read and checked once when the server starts.
@Component
public class StoryCatalog {

    // Chapter id -> story, in play order.
    private final Map<String, Story> stories = new LinkedHashMap<>();

    // Spring passes the checker in.
    public StoryCatalog(StoryChecker checker) {
        // Go through the chapters.
        for (String id : StoryLoader.chapterIds()) {
            // Read the files.
            Story story = StoryLoader.loadChapter(id);
            // Check them.
            StoryChecker.Report report = checker.check(story);
            List<String> errors = report.errors();
            // The server does not start with a broken story: the error shows up for us, not for players.
            if (!errors.isEmpty()) {
                throw new IllegalStateException("Chapter " + id + " is broken: " + errors);
            }
            // Add to the list.
            // Deaths the player can find: endings reached by at least one path that are not survivals.
            List<String> deaths = story.endings().stream()
                    .filter(ending -> !ending.won())
                    .map(Story.Ending::id)
                    .filter(endingId -> report.analysis().endingPercent().getOrDefault(endingId, 0.0) > 0)
                    .toList();
            stories.put(id, story.withDeaths(deaths));
        }
    }

    // Every chapter, in play order.
    public List<Story> all() {
        // Return a copy that cannot be changed.
        return List.copyOf(stories.values());
    }

    // Returns the chapter with the given name, or null.
    public Story findById(String id) {
        // The story found, or null.
        return stories.get(id);
    }
}
