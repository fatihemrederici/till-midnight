package com.tillmidnight.api.run;

// Stats for a story and one ending.
public record StoryStats(
        // All runs.
        int runs,
        // Distinct players.
        int players,
        // Runs that survived.
        int survived,
        // Runs that reached this ending.
        int sameEnding) {}
