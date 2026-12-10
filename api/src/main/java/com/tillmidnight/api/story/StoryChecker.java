package com.tillmidnight.api.story;

import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Component;

// Says whether a story can be played: first its structure, then every path.
// Used both when the server starts and at /internal/validate.
@Component
public class StoryChecker {

    // The check's result. Empty errors means the story is valid; if the structure is broken, analysis is null.
    public record Report(List<String> errors, StoryAnalysis analysis) {}

    // Structure check.
    private final StoryValidator validator;
    // Path analysis.
    private final StoryAnalyzer analyzer;

    // Spring passes both in.
    public StoryChecker(StoryValidator validator, StoryAnalyzer analyzer) {
        this.validator = validator;
        this.analyzer = analyzer;
    }

    // Checks the story in every language.
    public Report check(Story story) {
        // A story going into the game needs every language.
        return check(story, StoryValidator.LANGUAGES);
    }

    // Checks the story only in the given languages.
    public Report check(Story story, List<String> languages) {
        // Find structure errors.
        List<String> errors = new ArrayList<>(validator.validate(story, languages));
        // Trying paths is not safe if the structure is broken.
        if (!errors.isEmpty()) {
            return new Report(errors, null);
        }

        // Try every path.
        StoryAnalysis analysis = analyzer.analyze(story);
        // There must be a path that survives.
        if (analysis.survivalPercent() == 0) {
            errors.add("Story has no surviving path");
        }
        // No card may be unreachable.
        analysis.unreachableCards().forEach(id -> errors.add("Card can never appear: " + id));
        // No ending may be unreachable.
        analysis.unreachableEndings().forEach(id -> errors.add("Ending can never be reached: " + id));
        // Return the report.
        return new Report(errors, analysis);
    }
}
