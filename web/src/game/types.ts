// These types are the TypeScript form of the Java Story record. Like struct definitions in Swift.

// The game's languages.
export type Language = "en" | "tr" | "pl";

// A text in three languages.
export type Text = Record<Language, string>;

// Condition: {"emily": true} means the flag must be true.
export type Condition = Record<string, boolean>;

// Swipe direction.
export type Side = "left" | "right";

// Where the card happens. A meter death is chosen by this place.
export type Place = "street" | "home" | "work";

// A choice's death rule: if the condition holds, the game ends. Without a condition it always kills.
export type Death = { when?: Condition; ending: string };

// The result of swiping the card.
export type Choice = {
  label: Text;
  effects?: Record<string, number>;
  set?: Condition;
  // The first death whose condition holds wins.
  deaths?: Death[];
  after?: Text;
  // Texts that replace after, based on earlier choices. The first that holds wins.
  variants?: { when: Condition; text: Text }[];
  // The sentence that tells this choice in the death chain.
  past: Text;
};

// A card.
export type Card = {
  id: string;
  time: string;
  // The time shown on screen when it differs from the real time. For example the kitchen clock that runs fast.
  shownTime?: string;
  place: Place;
  emoji: string;
  // The card's photo: a file in the chapter's images folder. Missing means an emoji is shown.
  image?: string;
  who: Text;
  text: Text;
  variants?: { when: Condition; text: Text }[];
  when?: Condition;
  left: Choice;
  right: Choice;
};

// A meter: Mind and Body in every chapter. At zero, a death comes based on the place.
export type Meter = {
  id: "mind" | "body";
  emoji: string;
  label: Text;
  endings: Record<Place, string>;
};

// An ending.
export type Ending = {
  id: string;
  won: boolean;
  when?: Condition;
  title: Text;
  text: Text;
  hint: Text;
  // A line that hints at this death, shown for a moment instead of the card when Mind is low.
  omen?: Text;
};

// One row on the chapter screen.
export type StorySummary = { id: string; title: Text; deaths: string[] };

// The whole story.
export type Story = {
  formatVersion: number;
  // The chapter's look, for example "flight". Missing means the default look.
  theme?: string;
  id: string;
  // Fingerprint of the rules. The server uses it to know which rules a run was played with.
  version: string;
  title: Text;
  vision: Text[];
  wake: Text;
  start: Record<string, number>;
  maxMeter: number;
  meters: Meter[];
  // Hidden trap flags. Setting one only plays a soft sound.
  traps: string[];
  cards: Card[];
  endings: Ending[];
  // Deaths the player can find. Worked out by the server.
  deaths: string[];
};

// The game's current state. If endingId is set, the game is over.
export type GameState = {
  flags: Condition;
  meters: Record<string, number>;
  // The next card. If the game ended in death, the card you died on.
  index: number;
  endingId: string | null;
  // The sentence resulting from the last choice. Shown on top of the next card.
  after: Text | null;
  // The choices in this run. The server replays them to check the result.
  choices: Side[];
};

// One step of the death chain: the time and that choice's past-tense sentence.
// card and flags: the card the choice was made on and the flags at that moment, to show its photo
// and the warning that came with it.
export type ChainStep = { time: string; text: Text; card: Card; flags: Condition };

// Stats in the server's run answer.
export type RunStats = { runs: number; players: number; survived: number; sameEnding: number };
