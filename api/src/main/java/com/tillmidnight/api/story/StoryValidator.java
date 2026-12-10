package com.tillmidnight.api.story;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Stream;
import org.springframework.stereotype.Component;

// Checks whether a story follows the rules. It does not try paths; StoryAnalyzer does that.
// These rules are the game's design: no free choice, every death has a cause, every trap kills somewhere.
@Component
public class StoryValidator {

    // The game's languages.
    public static final List<String> LANGUAGES = List.of("en", "tr", "pl");

    // Most cards in a chapter.
    private static final int MAX_CARDS = 40;

    // Checks the story only in the given languages. Drafts can be checked with one language.
    public List<String> validate(Story story, List<String> languages) {
        // Drop missing-text errors for languages not given.
        return validate(story).stream()
                .filter(error -> LANGUAGES.stream()
                        .filter(language -> !languages.contains(language))
                        .noneMatch(language -> error.endsWith(": missing language " + language)))
                .toList();
    }

    // Checks the story in every language. Empty list: no errors.
    public List<String> validate(Story story) {
        // Errors found.
        List<String> errors = new ArrayList<>();
        // Without a story we cannot go on.
        if (story == null) {
            errors.add("Story is empty");
            return errors;
        }
        // Without the required fields we cannot go on.
        if (story.id() == null || story.meters() == null || story.cards() == null || story.endings() == null
                || story.start() == null) {
            errors.add("id, start, meters, cards and endings are required");
            return errors;
        }
        // Format version.
        if (story.formatVersion() != 2) {
            errors.add("formatVersion must be 2");
        }
        // Look name: lowercase and dashes. The web picks the chapter's style by this name.
        if (story.theme() != null && !story.theme().matches("[a-z-]+")) {
            errors.add("theme must look like flight");
        }
        // Number of cards.
        if (story.cards().isEmpty() || story.cards().size() > MAX_CARDS) {
            errors.add("A story must have between 1 and " + MAX_CARDS + " cards");
        }
        // Title, wake line and vision.
        checkText(story.title(), "title", errors);
        checkText(story.wake(), "wake", errors);
        if (story.vision() == null || story.vision().isEmpty()) {
            errors.add("vision is required");
        } else {
            story.vision().forEach(line -> checkText(line, "vision", errors));
        }

        // Endings.
        Set<String> endingIds = new HashSet<>();
        Set<String> deathIds = new HashSet<>();
        for (Story.Ending ending : story.endings()) {
            // No id twice.
            if (!endingIds.add(ending.id())) {
                errors.add("Duplicate ending: " + ending.id());
            }
            // Deaths are kept separately.
            if (!ending.won()) {
                deathIds.add(ending.id());
                // The Mind effect needs a line for every death.
                checkText(ending.omen(), "Ending " + ending.id() + " omen", errors);
            }
            // Texts.
            checkText(ending.title(), "Ending " + ending.id() + " title", errors);
            checkText(ending.text(), "Ending " + ending.id() + " text", errors);
            checkText(ending.hint(), "Ending " + ending.id() + " hint", errors);
        }
        // There must be an unconditional survival, or no ending may hold at midnight.
        if (story.endings().stream().noneMatch(e -> e.won() && e.when() == null)) {
            errors.add("A story needs a winning ending without a condition");
        }

        // Meters: the same two in every chapter, in the same order.
        List<String> meterIds = story.meters().stream().map(Story.Meter::id).toList();
        if (!meterIds.equals(Story.METERS)) {
            errors.add("Meters must be exactly " + Story.METERS);
        }
        for (Story.Meter meter : story.meters()) {
            // Name.
            checkText(meter.label(), "Meter " + meter.id(), errors);
            // A death for every place.
            for (String place : Story.PLACES) {
                String ending = meter.endings() == null ? null : meter.endings().get(place);
                if (!deathIds.contains(ending)) {
                    errors.add("Meter " + meter.id() + ": needs a death for " + place);
                }
            }
            // Starting value.
            Integer value = story.start().get(meter.id());
            if (value == null || value < 1 || value > story.maxMeter()) {
                errors.add("Meter " + meter.id() + ": start must be between 1 and " + story.maxMeter());
            }
        }

        // Flags set true by some choice. Catches typos in conditions.
        Set<String> setFlags = new HashSet<>();
        story.cards().stream()
                .flatMap(card -> Stream.of(card.left(), card.right()))
                .filter(Objects::nonNull)
                .filter(choice -> choice.set() != null)
                .forEach(choice -> choice.set().forEach((flag, value) -> {
                    if (value) {
                        setFlags.add(flag);
                    }
                }));
        // Flags used in conditions.
        Set<String> usedFlags = new HashSet<>();

        // Cards.
        Set<String> cardIds = new HashSet<>();
        String previousTime = "";
        for (Story.Card card : story.cards()) {
            // No id twice.
            if (!cardIds.add(card.id())) {
                errors.add("Duplicate card: " + card.id());
            }
            String name = "Card " + card.id();
            // Place.
            if (!Story.PLACES.contains(card.place())) {
                errors.add(name + ": place must be one of " + Story.PLACES);
            }
            // Time format and order.
            if (card.time() == null || !card.time().matches("[0-2][0-9]:[0-5][0-9]")) {
                errors.add(name + ": time must look like 14:30");
            } else if (card.time().compareTo(previousTime) < 0) {
                errors.add(name + ": time goes backwards");
            } else {
                previousTime = card.time();
            }
            // Photo name: lowercase letters, digits, dashes and .jpg.
            if (card.image() != null && !card.image().matches("[a-z0-9-]+\\.jpg")) {
                errors.add(name + ": image must look like bus-stop.jpg");
            }
            // The shown time must use the time format too.
            if (card.shownTime() != null && !card.shownTime().matches("[0-2][0-9]:[0-5][0-9]")) {
                errors.add(name + ": shownTime must look like 14:30");
            }
            // Texts.
            checkText(card.who(), name + " who", errors);
            checkText(card.text(), name + " text", errors);
            // Conditions.
            checkFlags(card.when(), name, setFlags, usedFlags, errors);
            if (card.variants() != null) {
                for (Story.Variant variant : card.variants()) {
                    checkText(variant.text(), name + " variant", errors);
                    checkFlags(variant.when(), name + " variant", setFlags, usedFlags, errors);
                }
            }
            // Both choices are required.
            if (card.left() == null || card.right() == null) {
                errors.add(name + ": left and right are required");
                continue;
            }
            checkChoice(card, card.left(), name + " left", deathIds, setFlags, usedFlags, errors);
            checkChoice(card, card.right(), name + " right", deathIds, setFlags, usedFlags, errors);
        }
        // Survival conditions use flags too.
        story.endings().forEach(e -> checkFlags(e.when(), "Ending " + e.id(), setFlags, usedFlags, errors));

        // Traps: each must be set somewhere and matter somewhere.
        for (String trap : story.traps() == null ? List.<String>of() : story.traps()) {
            if (!setFlags.contains(trap)) {
                errors.add("Trap " + trap + " is never set");
            }
            if (!usedFlags.contains(trap)) {
                errors.add("Trap " + trap + " never matters");
            }
        }
        // Errors.
        return errors;
    }

    // Checks a choice.
    private void checkChoice(
            Story.Card card, Story.Choice choice, String name, Set<String> deathIds,
            Set<String> setFlags, Set<String> usedFlags, List<String> errors) {
        // Texts.
        checkText(choice.label(), name + " label", errors);
        checkText(choice.past(), name + " past", errors);
        // Meters can only be mind and body.
        if (choice.effects() != null) {
            for (String meter : choice.effects().keySet()) {
                if (!Story.METERS.contains(meter)) {
                    errors.add(name + ": unknown meter " + meter);
                }
            }
        }
        // Deaths.
        List<Story.Death> deaths = choice.deaths() == null ? List.of() : choice.deaths();
        boolean alwaysDies = false;
        for (Story.Death death : deaths) {
            // It must be a known death.
            if (!deathIds.contains(death.ending())) {
                errors.add(name + ": unknown ending " + death.ending());
            }
            checkFlags(death.when(), name, setFlags, usedFlags, errors);
            // Every death needs a cause: its own condition or the card's depends on at least one flag.
            if (!hasTrueFlag(death.when()) && !hasTrueFlag(card.when())) {
                errors.add(name + ": a death needs a trap or a card condition");
            }
            // A death without a condition always kills.
            if (death.when() == null) {
                alwaysDies = true;
            }
        }
        // A result text is required unless the choice always kills.
        if (!alwaysDies) {
            checkText(choice.after(), name + " after", errors);
        }
        // Result texts that depend on state.
        if (choice.variants() != null) {
            for (Story.Variant variant : choice.variants()) {
                checkText(variant.text(), name + " variant", errors);
                checkFlags(variant.when(), name + " variant", setFlags, usedFlags, errors);
            }
        }
        // No free choice: it lowers a meter, sets a flag or can kill.
        boolean costs = (choice.effects() != null && choice.effects().values().stream().anyMatch(v -> v < 0))
                || (choice.set() != null && choice.set().containsValue(true))
                || !deaths.isEmpty();
        if (!costs) {
            errors.add(name + ": every choice needs a cost");
        }
    }

    // Checks that the flags in a condition are set somewhere and records the ones used.
    private void checkFlags(
            Map<String, Boolean> when, String name, Set<String> setFlags, Set<String> usedFlags, List<String> errors) {
        // No condition, nothing to check.
        if (when == null) {
            return;
        }
        for (String flag : when.keySet()) {
            // If no choice sets this flag, it is most likely a typo.
            if (!setFlags.contains(flag)) {
                errors.add(name + ": flag " + flag + " is never set");
            }
            usedFlags.add(flag);
        }
    }

    // Is there at least one flag that must be true in the condition?
    private static boolean hasTrueFlag(Map<String, Boolean> when) {
        // No condition, no.
        return when != null && when.containsValue(true);
    }

    // Checks that the text is filled in all three languages.
    private void checkText(Map<String, String> text, String name, List<String> errors) {
        // None at all.
        if (text == null) {
            errors.add(name + ": text is missing");
            return;
        }
        // Each language.
        for (String language : LANGUAGES) {
            String value = text.get(language);
            if (value == null || value.isBlank()) {
                errors.add(name + ": missing language " + language);
            }
        }
    }
}
