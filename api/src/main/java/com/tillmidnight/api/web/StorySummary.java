package com.tillmidnight.api.web;

import java.util.List;
import java.util.Map;

// One row on the chapter screen. The whole chapter is not sent until the player picks it.
public record StorySummary(String id, Map<String, String> title, List<String> deaths) {}
