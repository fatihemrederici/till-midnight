package com.tillmidnight.api.story;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;

// The story engine. Deterministic: the same choices always give the same ending.
// engine.ts in the web client is a copy of the same rules; both are checked with the same test file.
@Component
public class StoryEngine {

    // Swipe direction.
    public enum Side { LEFT, RIGHT }

    // The game's current state. index: the next card. If endingId is set, the game is over.
    public record State(Map<String, Boolean> flags, Map<String, Integer> meters, int index, String endingId) {}

    // The result of a run.
    public record Result(String endingId, boolean won, int cardsPlayed) {}

    // Starts a new game.
    public State start(Story story) {
        // No flags, starting meters, the first card that fits.
        Map<String, Boolean> flags = Map.of();
        return new State(flags, story.start(), nextCard(story, flags, 0), null);
    }

    // The card in front of the player.
    public Story.Card currentCard(Story story, State state) {
        // The next card.
        return story.cards().get(state.index());
    }

    // Applies a choice and returns the new state. The old state does not change.
    public State step(Story story, State state, Side side) {
        // The current card.
        Story.Card card = currentCard(story, state);
        // The chosen side.
        Story.Choice choice = side == Side.LEFT ? card.left() : card.right();

        // Death conditions look at the state before the choice's flags are added. The first that holds wins.
        if (choice.deaths() != null) {
            for (Story.Death death : choice.deaths()) {
                if (holds(death.when(), state.flags())) {
                    return new State(state.flags(), state.meters(), state.index(), death.ending());
                }
            }
        }

        // Copy the flags and add the choice's flags.
        Map<String, Boolean> flags = new HashMap<>(state.flags());
        // set may be empty.
        if (choice.set() != null) {
            flags.putAll(choice.set());
        }

        // Copy the meters and apply the effects.
        Map<String, Integer> meters = new HashMap<>(state.meters());
        // effects may be empty.
        if (choice.effects() != null) {
            for (Map.Entry<String, Integer> effect : choice.effects().entrySet()) {
                // Keep it between 0 and the maximum.
                int value = meters.get(effect.getKey()) + effect.getValue();
                meters.put(effect.getKey(), Math.min(story.maxMeter(), Math.max(0, value)));
            }
        }

        // If a meter hit zero, the first one in file order ends the game based on this card's place.
        for (Story.Meter meter : story.meters()) {
            if (meters.get(meter.id()) <= 0) {
                return new State(flags, meters, state.index(), meter.endings().get(card.place()));
            }
        }
        // The next card that fits.
        int next = nextCard(story, flags, state.index() + 1);
        // No cards left: midnight was reached.
        if (next < 0) {
            return new State(flags, meters, next, winningEnding(story, flags));
        }
        // The game goes on.
        return new State(flags, meters, next, null);
    }

    // Replays a list of choices from the start. The server runs this instead of trusting the browser's result.
    public Result play(Story story, List<Side> choices) {
        // Start the game.
        State state = start(story);
        // How many cards were played.
        int played = 0;
        // Apply the choices in order.
        for (Side side : choices) {
            // Extra choices after the game ended are invalid.
            if (state.endingId() != null) {
                throw new IllegalArgumentException("Too many choices");
            }
            state = step(story, state, side);
            played++;
        }
        // Choices ran out but the game did not end, so the run is unfinished.
        if (state.endingId() == null) {
            throw new IllegalArgumentException("Run is not finished");
        }
        // Find out whether the ending is a win.
        String endingId = state.endingId();
        boolean won = story.endings().stream().anyMatch(e -> e.id().equals(endingId) && e.won());
        return new Result(endingId, won, played);
    }

    // Do the given conditions hold? A flag never set counts as false. No conditions means true.
    public static boolean holds(Map<String, Boolean> condition, Map<String, Boolean> flags) {
        // No conditions.
        if (condition == null) {
            return true;
        }
        for (Map.Entry<String, Boolean> entry : condition.entrySet()) {
            // If a value differs from the expected one, it does not hold.
            if (flags.getOrDefault(entry.getKey(), false) != entry.getValue()) {
                return false;
            }
        }
        // All of them held.
        return true;
    }

    // Finds the first card from index from whose condition holds. -1 if none.
    private int nextCard(Story story, Map<String, Boolean> flags, int from) {
        for (int i = from; i < story.cards().size(); i++) {
            // If the condition holds, this is the card.
            if (holds(story.cards().get(i).when(), flags)) {
                return i;
            }
        }
        // No cards left.
        return -1;
    }

    // Finds the first survival ending whose condition holds.
    private String winningEnding(Story story, Map<String, Boolean> flags) {
        for (Story.Ending ending : story.endings()) {
            // A survival whose condition holds is the one.
            if (ending.won() && holds(ending.when(), flags)) {
                return ending.id();
            }
        }
        // The validator prevents this, but give a clear error anyway.
        throw new IllegalStateException("No winning ending matches");
    }
}
