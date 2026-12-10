package com.tillmidnight.api.story;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;

// Content checks for the chapter files. A new chapter is checked automatically once added.
class StoryContentTest {

    // Chapter ids given to the tests.
    static List<String> chapters() {
        // Read from chapters.json.
        return StoryLoader.chapterIds();
    }

    // Runs for every chapter.
    @ParameterizedTest
    @MethodSource("chapters")
    // No structure errors. Fails if a text is missing its Polish version.
    void hasNoStructuralErrors(String id) {
        // The error list must be empty.
        assertEquals(List.of(), new StoryValidator().validate(StoryLoader.loadChapter(id)));
    }

    // Runs for every chapter.
    @ParameterizedTest
    @MethodSource("chapters")
    // Every card and ending must be reachable, and survival must be possible.
    void everythingCanBeReached(String id) {
        // Try every path.
        StoryAnalysis analysis = new StoryAnalyzer(new StoryEngine()).analyze(StoryLoader.loadChapter(id));

        // No unseen cards.
        assertEquals(List.of(), analysis.unreachableCards());
        // No unreachable endings.
        assertEquals(List.of(), analysis.unreachableEndings());
        // Survival is possible but not easy.
        assertTrue(analysis.survivalPercent() > 0 && analysis.survivalPercent() < 50);
        // For information: the random player's results.
        System.out.println(id + " " + analysis);
    }
}
