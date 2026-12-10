package com.tillmidnight.api.story;

import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;
import org.springframework.stereotype.Component;

// Tries every path of choices with the real engine and works out the odds of each ending.
// The same state can be reached by different paths, so each state is computed once and stored (memoization).
// That way millions of paths are counted in milliseconds, not seconds.
@Component
public class StoryAnalyzer {

    // The real engine. The rules are never written twice.
    private final StoryEngine engine;

    // Spring passes the engine in itself.
    public StoryAnalyzer(StoryEngine engine) {
        this.engine = engine;
    }

    // Summary of what follows a state: which ending with what odds, how many paths, the longest path.
    private record Outcome(Map<String, Double> chance, long paths, int longest) {}

    // Analyses the story.
    public StoryAnalysis analyze(Story story) {
        // States already computed.
        Map<String, Outcome> memo = new HashMap<>();
        // Cards seen.
        Set<String> seenCards = new HashSet<>();
        // Flags still read by some condition after each card.
        List<Set<String>> live = liveFlags(story);
        // Compute from the start.
        Outcome all = visit(story, engine.start(story), memo, seenCards, live);

        // Find cards never seen.
        List<String> unreachableCards = story.cards().stream()
                .map(Story.Card::id)
                .filter(id -> !seenCards.contains(id))
                .toList();
        // A meter's place deaths are a safety net: Mind may never run out at work, for example, and that is not an error.
        Set<String> safetyNets = new HashSet<>();
        story.meters().forEach(meter -> safetyNets.addAll(meter.endings().values()));
        // Find endings never reached.
        List<String> unreachableEndings = story.endings().stream()
                .map(Story.Ending::id)
                .filter(id -> !all.chance().containsKey(id) && !safetyNets.contains(id))
                .toList();
        // Chance of survival.
        double survived = story.endings().stream()
                .filter(Story.Ending::won)
                .mapToDouble(ending -> all.chance().getOrDefault(ending.id(), 0.0))
                .sum();
        // Turn into percent, in the file's ending order.
        Map<String, Double> percent = new LinkedHashMap<>();
        story.endings().forEach(ending -> percent.put(ending.id(), round(all.chance().getOrDefault(ending.id(), 0.0))));
        // Build the report.
        return new StoryAnalysis(all.paths(), all.longest(), percent, unreachableCards, unreachableEndings, round(survived));
    }

    // Computes what follows a state. Calls itself to try both directions.
    private Outcome visit(Story story, StoryEngine.State state, Map<String, Outcome> memo, Set<String> seenCards, List<Set<String>> live) {
        // If the game is over: one path, one certain ending.
        if (state.endingId() != null) {
            return new Outcome(Map.of(state.endingId(), 1.0), 1, 0);
        }
        // If this state was computed before, do not repeat it.
        String key = key(state, live.get(state.index()));
        Outcome known = memo.get(key);
        if (known != null) {
            return known;
        }
        // This card was seen.
        seenCards.add(engine.currentCard(story, state).id());
        // Results of both directions.
        Outcome left = visit(story, engine.step(story, state, StoryEngine.Side.LEFT), memo, seenCards, live);
        Outcome right = visit(story, engine.step(story, state, StoryEngine.Side.RIGHT), memo, seenCards, live);
        // The random player picks each direction half the time.
        Map<String, Double> chance = new HashMap<>();
        left.chance().forEach((id, p) -> chance.merge(id, p / 2, Double::sum));
        right.chance().forEach((id, p) -> chance.merge(id, p / 2, Double::sum));
        // Store and return the result.
        Outcome outcome = new Outcome(chance, left.paths() + right.paths(), 1 + Math.max(left.longest(), right.longest()));
        memo.put(key, outcome);
        return outcome;
    }

    // For every card: the flags read by a condition from that card on.
    // A flag that is never asked again cannot change the result. Leaving it out of the key merges equal states,
    // so memory does not blow up on large chapters.
    private static List<Set<String>> liveFlags(Story story) {
        // Ending conditions are asked at the end of the game, so they count for every card.
        Set<String> tail = new HashSet<>();
        story.endings().forEach(ending -> addKeys(tail, ending.when()));
        // Collect from the end to the start.
        java.util.ArrayList<Set<String>> live = new java.util.ArrayList<>();
        Set<String> running = new HashSet<>(tail);
        for (int i = story.cards().size() - 1; i >= 0; i--) {
            Story.Card card = story.cards().get(i);
            addKeys(running, card.when());
            for (Story.Choice choice : List.of(card.left(), card.right())) {
                if (choice.deaths() != null) {
                    choice.deaths().forEach(death -> addKeys(running, death.when()));
                }
            }
            live.add(0, new HashSet<>(running));
        }
        // When the game ends, the index shown can be past the last card.
        live.add(new HashSet<>(tail));
        return live;
    }

    // Adds the flag names in a condition to the set.
    private static void addKeys(Set<String> into, Map<String, Boolean> when) {
        if (when != null) {
            into.addAll(when.keySet());
        }
    }

    // Turns a state into one string: card, meters and the flags that still matter.
    private String key(StoryEngine.State state, Set<String> live) {
        // Flags that are true and will be asked later, sorted.
        Set<String> on = new TreeSet<>();
        state.flags().forEach((flag, value) -> {
            if (value && live.contains(flag)) {
                on.add(flag);
            }
        });
        // Meters, sorted.
        return state.index() + "|" + new TreeMap<>(state.meters()) + "|" + on;
    }

    // Turns a probability into percent with one decimal.
    private static double round(double chance) {
        // Example: 0.1234 -> 12.3
        return Math.round(chance * 1000) / 10.0;
    }
}
