// Cards with a countdown. A few critical moments per chapter give the player only seconds to choose.
// If time runs out, the card goes to `side`: what a person in panic would do, which is not always
// the safe choice. Running out of time is an ordinary choice, so the server replays it like any other.
import type { Side } from "./types";

export type Timer = { seconds: number; side: Side };

export const TIMERS: Record<string, Record<string, Timer>> = {
  "first-day": {
    // Someone is running at you, the road looks empty: you run.
    "red-light": { seconds: 7, side: "right" },
    // Flames reach the hood: you grab the nearest thing, water.
    "pan-fire": { seconds: 7, side: "left" },
    // Emily on the railing: you shout.
    railing: { seconds: 7, side: "left" },
  },
  "last-flight": {
    // The crowd carries you onto the escalator.
    escalator: { seconds: 7, side: "left" },
    // Smoke under the door: you freeze in the room.
    alarm: { seconds: 8, side: "right" },
    // The main door is stuck: you follow the open door.
    "exit-door": { seconds: 7, side: "right" },
  },
  "new-years-eve": {
    // The boy runs at the tower: you shout.
    aisle: { seconds: 6, side: "right" },
    // The dog pulls: you hold on.
    biscuit: { seconds: 6, side: "left" },
    // Ten seconds to midnight: you count with the crowd.
    "midnight-square": { seconds: 8, side: "left" },
  },
};

// The countdown of this card, if it has one.
export function timerOf(storyId: string, cardId: string): Timer | null {
  return TIMERS[storyId]?.[cardId] ?? null;
}
