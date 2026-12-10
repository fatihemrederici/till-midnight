package com.tillmidnight.api.story;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;

// Rebuilds the story-paths files. Does not run with the normal tests.
// To run it: ./mvnw test -Dtest=UpdateStoryPaths -DupdateStoryPaths=true
// Paths number in the millions, so a seeded random sample is written, not all of them. Every ending is found at least once.
class UpdateStoryPaths {

    // How many paths to write.
    private static final int SAMPLE = 3000;

    // The real engine.
    private final StoryEngine engine = new StoryEngine();

    @Test
    @EnabledIfSystemProperty(named = "updateStoryPaths", matches = "true")
    void writePathFiles() throws Exception {
        // For every chapter.
        for (String id : StoryLoader.chapterIds()) {
            Story story = StoryLoader.loadChapter(id);
            // Same seed, same paths.
            Random random = new Random(id.hashCode());
            // Lines without repeats.
            Set<String> lines = new LinkedHashSet<>();
            // Play until every ending is found and the sample is full.
            Set<String> missing = new LinkedHashSet<>(new StoryAnalyzer(engine).analyze(story).endingPercent().entrySet()
                    .stream().filter(entry -> entry.getValue() > 0).map(java.util.Map.Entry::getKey).toList());
            for (int tries = 0; (lines.size() < SAMPLE || !missing.isEmpty()) && tries < 200_000; tries++) {
                String line = randomRun(story, random);
                lines.add(line);
                missing.remove(line.split(" ")[1]);
            }
            Files.write(Path.of("src/test/resources/story-paths/" + id + ".txt"), List.copyOf(lines));
        }
    }

    // Plays a random run and returns its "LRL ending" line.
    private String randomRun(Story story, Random random) {
        // Start from the beginning.
        StoryEngine.State state = engine.start(story);
        StringBuilder choices = new StringBuilder();
        // Until the game ends.
        while (state.endingId() == null) {
            boolean left = random.nextBoolean();
            choices.append(left ? 'L' : 'R');
            state = engine.step(story, state, left ? StoryEngine.Side.LEFT : StoryEngine.Side.RIGHT);
        }
        return choices + " " + state.endingId();
    }
}
