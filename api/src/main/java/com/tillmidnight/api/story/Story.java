package com.tillmidnight.api.story;

import java.util.List;
import java.util.Map;

// The Java form of a story JSON file. See docs/story-format.md for the rules.
// Texts are kept as Map<language, text>: {"en": "...", "tr": "...", "pl": "..."}.
public record Story(
        // Format version.
        int formatVersion,
        // The story's name, for example "first-day".
        String id,
        // Fingerprint of the rules. Not in the files; the loader computes it. It stays the same when only translations change.
        String version,
        // Title, in three languages.
        Map<String, String> title,
        // The chapter's look, for example "flight". Missing means the game's default look.
        String theme,
        // The opening vision lines.
        List<Map<String, String>> vision,
        // The line for waking from the vision.
        Map<String, String> wake,
        // Starting values of the meters.
        Map<String, Integer> start,
        // The highest value a meter can reach.
        int maxMeter,
        // Meters: the same two in every chapter, mind and body.
        List<Meter> meters,
        // Trap flags: invisible to the player; setting one only plays a soft sound.
        List<String> traps,
        // Cards, in the order they are played.
        List<Card> cards,
        // All endings: deaths and survivals.
        List<Ending> endings,
        // Deaths the player can really reach. Not in the file; computed from the analysis when the server starts.
        List<String> deaths) {

    // Returns the same story with its reachable deaths.
    public Story withDeaths(List<String> found) {
        // Records cannot change, so this is a new copy.
        return new Story(formatVersion, id, version, title, theme, vision, wake, start, maxMeter, meters, traps, cards, endings, found);
    }

    // Places a card can happen in. A meter death is chosen by place.
    public static final List<String> PLACES = List.of("street", "home", "work");
    // The meters of every chapter, in this order.
    public static final List<String> METERS = List.of("mind", "body");

    // A meter. At zero the game ends; endings says which ending comes for the current place.
    public record Meter(String id, String emoji, Map<String, String> label, Map<String, String> endings) {}

    // A card. If when is set, it appears only when the condition holds. place: street, home or work.
    // shownTime: the time shown on screen when it differs from the real time, for example a clock that runs fast.
    public record Card(
            String id,
            String time,
            String shownTime,
            String place,
            String emoji,
            // The card's photo: a file name in stories/<chapter>/images/. Missing means an emoji is shown.
            String image,
            Map<String, String> who,
            Map<String, String> text,
            List<Variant> variants,
            Map<String, Boolean> when,
            Choice left,
            Choice right) {}

    // Card text that depends on state.
    public record Variant(Map<String, Boolean> when, Map<String, String> text) {}

    // The result of swiping a card left or right.
    public record Choice(
            Map<String, String> label,
            Map<String, Integer> effects,
            Map<String, Boolean> set,
            // The first death whose condition holds ends the game.
            List<Death> deaths,
            Map<String, String> after,
            // Texts that replace after, based on earlier choices. The first that holds wins.
            List<Variant> variants,
            // The past-tense sentence that tells this choice in the death chain.
            Map<String, String> past) {}

    // This choice kills the player if the condition holds. Without a condition it always kills.
    public record Death(Map<String, Boolean> when, String ending) {}

    // An ending. If won is true it is a survival; when decides which survival is chosen.
    // omen: a line that hints at this death, shown for a moment instead of the card when Mind is low.
    public record Ending(
            String id,
            boolean won,
            Map<String, Boolean> when,
            Map<String, String> title,
            Map<String, String> text,
            Map<String, String> hint,
            Map<String, String> omen) {}
}
