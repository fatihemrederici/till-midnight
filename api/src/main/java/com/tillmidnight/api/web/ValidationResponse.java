package com.tillmidnight.api.web;

import com.tillmidnight.api.story.StoryAnalysis;
import java.util.List;

// The POST /internal/validate answer. If the structure is broken, analysis does not run and stays null.
public record ValidationResponse(boolean valid, List<String> errors, StoryAnalysis analysis) {}
