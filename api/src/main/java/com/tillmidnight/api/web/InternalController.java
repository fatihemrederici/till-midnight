package com.tillmidnight.api.web;

import com.tillmidnight.api.story.StoryChecker;
import com.tillmidnight.api.story.StoryLoader;
import java.util.List;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.core.JacksonException;

// The endpoint that checks stories written by the AI.
// Note: this endpoint must be protected before going live.
@RestController
public class InternalController {

    // Story check.
    private final StoryChecker checker;

    // Spring passes the checker in.
    public InternalController(StoryChecker checker) {
        this.checker = checker;
    }

    // Takes a {"rules": {...}, "texts": {"en": {...}}} package and answers whether it can be used.
    // Only the languages in the package are required, so a draft can be checked before translation.
    @PostMapping("/internal/validate")
    public ValidationResponse validate(@RequestBody String json) {
        // The package that was read.
        StoryLoader.Pack pack;
        try {
            // Parse the text.
            pack = StoryLoader.parsePack(json);
        } catch (JacksonException exception) {
            // Broken JSON or an unknown field.
            return new ValidationResponse(false, List.of("Invalid JSON: " + exception.getOriginalMessage()), null);
        } catch (IllegalArgumentException | ClassCastException exception) {
            // Missing package, wrong structure or unused text.
            return new ValidationResponse(false, List.of(exception.getMessage()), null);
        }
        // Check the story.
        StoryChecker.Report report = checker.check(pack.story(), pack.languages());
        // Return the report.
        return new ValidationResponse(report.errors().isEmpty(), report.errors(), report.analysis());
    }
}
