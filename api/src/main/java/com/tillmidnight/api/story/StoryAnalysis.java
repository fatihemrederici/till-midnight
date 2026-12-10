package com.tillmidnight.api.story;

import java.util.List;
import java.util.Map;

// The story's report. Odds are for a player who swipes left or right at random on every card.
public record StoryAnalysis(
        // Number of distinct paths.
        long paths,
        // Cards on the longest path.
        int longestRun,
        // Ending -> the random player's chance of reaching it, in percent.
        Map<String, Double> endingPercent,
        // Cards that appear on no path.
        List<String> unreachableCards,
        // Endings no path reaches.
        List<String> unreachableEndings,
        // The random player's chance of reaching midnight, in percent.
        double survivalPercent) {}
