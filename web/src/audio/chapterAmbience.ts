// Ambience that belongs to one chapter: its own recordings, by place and by card.
// Files live in public/audio/ambience/<chapter>/<name>.mp3. A missing file falls back to the next
// choice, and in the end to the shared ambience of the place, so the game is never silent.
import type { Place } from "../game/types";

type ChapterAmbience = {
  // The usual sound of each place in this chapter.
  places: Partial<Record<Place, string>>;
  // Cards with a sound of their own.
  cards: Record<string, string>;
};

const CHAPTERS: Record<string, ChapterAmbience> = {
  "last-flight": {
    places: { work: "airport", street: "rain", home: "hotel" },
    cards: {
      cabin: "cabin",
      escalator: "sirens",
      ride: "taxi",
      // The open window of the high room: the hotel quiet, and a plane taking off over it.
      "window-high": "room-planes",
      smell: "boiler",
      dinner: "bar",
      bar: "bar",
      rooftop: "rooftop",
      "roof-alone": "rooftop",
      alarm: "fire",
      "stairs-fire": "fire",
      "exit-door": "fire",
      count: "outside",
    },
  },
  "new-years-eve": {
    // Home keeps the shared quiet in the morning; the evening cards have their own sound below.
    places: { work: "supermarket", street: "winter-street" },
    cards: {
      "freezer-door": "cold-room",
      "ice-bags": "cold-room",
      tram: "tram",
      maya: "evening",
      rockets: "evening",
      dinner: "evening",
      alarm: "smoke-alarm",
      chill: "evening",
      tacos: "party",
      lanterns: "party",
      candles: "party",
      "square-call": "evening",
      "square-night": "square",
      biscuit: "dog-night",
      "ice-drinks": "evening",
      "midnight-home": "evening",
      "midnight-square": "square",
    },
  },
};

// Recordings that tell a moment rather than fill the room: they start from the beginning, not
// from a random point, so what the card says is heard at once.
const FROM_START = new Set([
  "last-flight/room-planes",
  "new-years-eve/smoke-alarm",
  "new-years-eve/tram",
  "new-years-eve/dog-night",
]);
export function startsFromBeginning(name: string): boolean {
  return FROM_START.has(name);
}

// The ambience to try for a card, best first: the card's own, the chapter's place, the shared place.
export function ambienceChoices(storyId: string, cardId: string, place: Place): string[] {
  const chapter = CHAPTERS[storyId];
  const choices: string[] = [];
  const own = chapter?.cards[cardId];
  if (own) choices.push(`${storyId}/${own}`);
  const usual = chapter?.places[place];
  if (usual) choices.push(`${storyId}/${usual}`);
  choices.push(place);
  return choices;
}
