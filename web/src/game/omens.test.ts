import { describe, expect, it } from "vitest";
import { armedEndings, omenText, pickOmen } from "./omens";
import { newGame } from "./engine";
import type { Story } from "./types";

// Rules of every chapter.
const stories = import.meta.glob("../../../stories/*/story.json", { eager: true });
const chapters = Object.values(stories).map((module) => module as unknown as Story);
// The First Day.
const day = chapters.find((story) => story.id === "first-day")!;
// Deaths with a line: the rules file has no texts, so the deaths are given directly.
const known = day.endings.filter((ending) => !ending.won).map((ending) => ending.id);

describe("omens", () => {
  // When Mind drops to 1, a Mind death counts as close; the death depends on the card's place.
  it("knows a meter at 1 is close to its death", () => {
    const state = newGame(day);
    const mind = day.meters.find((meter) => meter.id === "mind")!;
    const place = day.cards[state.index].place;
    expect(armedEndings(day, state)).not.toContain(mind.endings[place]);
    const low = { ...state, meters: { ...state.meters, mind: 1 } };
    expect(armedEndings(day, low)).toContain(mind.endings[place]);
  });

  // When it tells the truth it picks a death that is close, and never repeats the same line.
  it("sometimes tells the truth and never repeats", () => {
    const state = { ...newGame(day), meters: { mind: 1, body: 6 } };
    const armed = armedEndings(day, state);
    // random 0: the true path is picked.
    const truth = pickOmen(day, state, known, null, () => 0);
    expect("ending" in truth && armed.includes(truth.ending)).toBe(true);
    // The last line does not come again.
    for (let i = 0; i < 50; i++) expect(pickOmen(day, state, known, truth)).not.toEqual(truth);
    // A chapter without lines uses a general line.
    const generic = pickOmen(day, state, [], null, () => 0.5);
    expect(omenText(day, generic, "tr")).not.toBe("");
  });
});
