package com.tillmidnight.api.web;

import com.tillmidnight.api.run.StoryStats;

// The POST /runs answer: the ending and stats the server worked out.
public record RunResponse(String endingId, boolean won, StoryStats stats) {}
