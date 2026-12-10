package com.tillmidnight.api.story;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.tillmidnight.api.story.StoryEngine.Side;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.core.io.ClassPathResource;

// Engine tests. Spring is not started; the engine is built directly.
class StoryEngineTest {

    // A real chapter.
    private final Story story = StoryLoader.loadChapter("first-day");
    // The engine under test.
    private final StoryEngine engine = new StoryEngine();

    // Every chapter.
    static List<String> chapters() {
        return StoryLoader.chapterIds();
    }

    // Every path in the story-paths file ends with the expected ending. The web engine is tested with the same file.
    @ParameterizedTest
    @MethodSource("chapters")
    void everyKnownPathEndsAsExpected(String id) throws IOException {
        // Load the chapter.
        Story chapter = StoryLoader.loadChapter(id);
        // Lines look like "LRL stairs".
        List<String> lines = new ClassPathResource("story-paths/" + id + ".txt")
                .getContentAsString(StandardCharsets.UTF_8)
                .lines()
                .toList();
        // Play each line.
        for (String line : lines) {
            String[] parts = line.split(" ");
            List<Side> choices = parts[0].chars().mapToObj(c -> c == 'L' ? Side.LEFT : Side.RIGHT).toList();
            assertEquals(parts[1], engine.play(chapter, choices).endingId(), line);
        }
        // The file must not be empty.
        assertTrue(lines.size() > 100);
    }

    // A small test chapter: when Mind runs out, the death is chosen by the current place.
    private static final String MINI = """
            {"rules":{"formatVersion":2,"id":"mini","start":{"mind":1,"body":2},"maxMeter":5,
            "meters":[{"id":"mind","emoji":"x","endings":{"street":"m-street","home":"m-home","work":"m-work"}},
            {"id":"body","emoji":"x","endings":{"street":"b-street","home":"b-home","work":"b-work"}}],
            "traps":["oil"],
            "cards":[{"id":"a","time":"10:00","place":"street","emoji":"x",
            "left":{"effects":{"body":-1},"set":{"oil":true}},"right":{"set":{"water":true}}},
            {"id":"b","time":"11:00","place":"home","emoji":"x",
            "left":{"deaths":[{"when":{"oil":true},"ending":"fire"},{"when":{"water":true},"ending":"flood"}]},
            "right":{"effects":{"mind":-1}}}],
            "endings":[{"id":"m-street","won":false},{"id":"m-home","won":false},{"id":"m-work","won":false},
            {"id":"b-street","won":false},{"id":"b-home","won":false},{"id":"b-work","won":false},
            {"id":"fire","won":false},{"id":"flood","won":false},{"id":"win","won":true}]},
            "texts":{"en":{"title":"t","vision":["v"],"wake":"w","meters":{"mind":"M","body":"B"},
            "cards":{"a":{"who":"w","text":"t","left":{"label":"l","after":"a","past":"p"},"right":{"label":"r","after":"a","past":"p"}},
            "b":{"who":"w","text":"t","left":{"label":"l","after":"a","past":"p"},"right":{"label":"r","after":"a","past":"p"}}},
            "endings":{"m-street":{"title":"t","text":"t","hint":"h","omen":"o"},"m-home":{"title":"t","text":"t","hint":"h","omen":"o"},
            "m-work":{"title":"t","text":"t","hint":"h","omen":"o"},"b-street":{"title":"t","text":"t","hint":"h","omen":"o"},
            "b-home":{"title":"t","text":"t","hint":"h","omen":"o"},"b-work":{"title":"t","text":"t","hint":"h","omen":"o"},
            "fire":{"title":"t","text":"t","hint":"h","omen":"o"},"flood":{"title":"t","text":"t","hint":"h","omen":"o"},
            "win":{"title":"t","text":"t","hint":"h"}}}}}
            """;

    // When a meter runs out, the death is chosen by that card's place.
    @Test
    void anEmptyMeterKillsYouWhereYouAre() {
        Story mini = StoryLoader.parsePack(MINI).story();
        // Mind runs out at home.
        assertEquals("m-home", engine.play(mini, List.of(Side.RIGHT, Side.RIGHT)).endingId());
    }

    // If a trap was set, the choice that triggers it kills; on one choice the first death that holds wins.
    @Test
    void aTrapKillsWhenItIsTriggered() {
        Story mini = StoryLoader.parsePack(MINI).story();
        assertEquals("fire", engine.play(mini, List.of(Side.LEFT, Side.LEFT)).endingId());
        assertEquals("flood", engine.play(mini, List.of(Side.RIGHT, Side.LEFT)).endingId());
    }

    // The small chapter passes the validator too.
    @Test
    void theMiniStoryIsValid() {
        Story mini = StoryLoader.parsePack(MINI).story();
        assertEquals(List.of(), new StoryValidator().validate(mini, List.of("en")));
    }

    // You took the sedative, then an hour later chose the freshly washed stairs.
    @Test
    void aSedativeKillsYouOnTheMoppedStairs() {
        // Walk away, news, wait, sit, I am sick, sedative, stairs.
        StoryEngine.Result result = engine.play(story, List.of(
                Side.RIGHT, Side.RIGHT, Side.LEFT, Side.LEFT, Side.RIGHT, Side.LEFT, Side.LEFT));

        assertEquals("stairs", result.endingId());
        assertEquals(false, result.won());
        assertEquals(7, result.cardsPlayed());
    }

    // Unfinished or too long runs are rejected.
    @Test
    void rejectsInvalidRuns() {
        assertThrows(IllegalArgumentException.class, () -> engine.play(story, List.of(Side.LEFT)));
        assertThrows(IllegalArgumentException.class, () -> engine.play(story, List.of(
                Side.RIGHT, Side.RIGHT, Side.LEFT, Side.LEFT, Side.RIGHT, Side.LEFT, Side.LEFT, Side.LEFT)));
    }

    // A flag never set counts as false.
    @Test
    void treatsMissingFlagsAsFalse() {
        assertTrue(StoryEngine.holds(null, Map.of()));
        assertTrue(StoryEngine.holds(Map.of("emily", false), Map.of()));
    }
}
