package com.tillmidnight.api.run;

import java.util.UUID;

// A run to save.
public record SavedRun(
        UUID runId,
        UUID playerId,
        String storyId,
        String storyVersion,
        String endingId,
        boolean won,
        int cardsPlayed) {}
