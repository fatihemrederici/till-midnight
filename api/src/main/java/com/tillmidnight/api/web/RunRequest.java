package com.tillmidnight.api.web;

import com.tillmidnight.api.story.StoryEngine;
import java.util.List;
import java.util.UUID;

// The POST /runs request. The browser sends the choices, not the result; the server works out the result.
public record RunRequest(
        String storyId,
        String storyVersion,
        UUID runId,
        UUID playerId,
        List<StoryEngine.Side> choices) {}
