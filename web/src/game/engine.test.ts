import { describe, expect, it } from "vitest";
import { dayProgress } from "./clock";
import {
  afterText,
  cardText,
  choose,
  deathChain,
  escapeOf,
  escapesOf,
  holds,
  newGame,
  replay,
} from "./engine";
import type { Card, Choice, Side, Story, Text } from "./types";

// Rules of every chapter. The engine never reads texts, so language files are not needed.
const stories = import.meta.glob("../../../stories/*/story.json", { eager: true });
// Expected paths: the files the Java test uses. Lines look like "LRL stairs".
const allPaths = import.meta.glob("../../../api/src/test/resources/story-paths/*.txt", {
  eager: true,
  query: "?raw",
  import: "default",
}) as Record<string, string>;
// Chapter id -> rules.
const chapters = Object.values(stories).map((module) => module as unknown as Story);

// Id of the next card.
const story_card = (story: Story, index: number) => story.cards[index].id;

// The same text in three languages, for tests.
const text = (value: string): Text => ({ en: value, tr: value, pl: value });

// Engine tests.
describe("engine", () => {
  // A new chapter is covered automatically once it is added.
  it("finds every chapter", () => {
    // There are three chapters.
    expect(chapters.map((story) => story.id).sort()).toEqual([
      "first-day",
      "last-flight",
      "new-years-eve",
    ]);
  });

  // Results must match the Java engine exactly.
  it.each(chapters.map((story) => [story.id, story] as const))(
    "ends every known path of %s like the server does",
    (id, story) => {
      // The chapter's path file.
      const path = Object.keys(allPaths).find((key) => key.endsWith(`/${id}.txt`))!;
      // The file's lines.
      const lines = allPaths[path].trim().split("\n");
      // Try every path.
      for (const line of lines) {
        // Split the choices and the ending.
        const [choices, ending] = line.split(" ");
        // Start the game.
        let state = newGame(story);
        // Apply each choice.
        for (const letter of choices) {
          const side: Side = letter === "L" ? "left" : "right";
          state = choose(story, state, side);
        }
        // The expected ending.
        expect(state.endingId).toBe(ending);
        // The choices must be recorded.
        expect(state.choices.length).toBe(choices.length);
      }
    },
  );

  // A meter that hits zero must go into crisis and return to 1 once paid.
  // A small test chapter. Texts exist only in the "past" field used by the chain.
  const step = (past: string, extra: object = {}) => ({
    label: text(past),
    past: text(past),
    ...extra,
  });
  const mini = {
    start: { mind: 1, body: 3 },
    maxMeter: 5,
    meters: [
      { id: "mind", endings: { street: "m-street", home: "m-home", work: "m-work" } },
      { id: "body", endings: { street: "b-street", home: "b-home", work: "b-work" } },
    ],
    traps: ["oil"],
    cards: [
      {
        id: "a",
        time: "10:00",
        place: "street",
        left: step("heated oil", { set: { oil: true } }),
        right: step("skipped", { effects: { body: -1 } }),
      },
      {
        id: "b",
        time: "11:00",
        place: "home",
        left: step("answered", { set: { call: true } }),
        right: step("ignored", { effects: { body: -1 } }),
      },
      {
        id: "c",
        time: "12:00",
        place: "home",
        when: { call: true },
        left: step("poured water", { deaths: [{ when: { oil: true }, ending: "fire" }] }),
        right: step("panicked", { effects: { mind: -1 } }),
      },
    ],
    endings: [
      { id: "fire", won: false },
      { id: "m-home", won: false },
      { id: "win", won: true },
    ],
  } as unknown as Story;

  // When a meter runs out, the death is chosen by that card's place.
  it("ends by place when a meter runs out", () => {
    let state = choose(mini, newGame(mini), "left");
    state = choose(mini, state, "left");
    state = choose(mini, state, "right");
    expect(state.endingId).toBe("m-home");
    expect(story_card(mini, state.index)).toBe("c");
  });

  // Taking the safe side of a card whose other side a set trap made deadly is a narrow escape.
  it("notices a death escaped because of a set trap", () => {
    const trapped = replay(mini, ["left", "left"]);
    expect(escapeOf(mini, trapped, "right")?.ending).toBe("fire");
    // The cause is the choice that heated the oil.
    expect(escapeOf(mini, trapped, "right")?.cause?.card.id).toBe("a");
    expect(escapeOf(mini, trapped, "left")).toBeNull();
    // Without the trap, the same card is no escape.
    const safe = replay(mini, ["right", "left"]);
    expect(escapeOf(mini, safe, "right")).toBeNull();
  });

  // In a real chapter: earbuds in, then waiting at the red light escapes the truck.
  it("lists the escapes of a run", () => {
    const firstDay = chapters.find((chapter) => chapter.id === "first-day")!;
    const escapes = escapesOf(firstDay, ["right", "left", "left"]);
    expect(escapes.map((escape) => escape.ending)).toEqual(["horn"]);
  });

  // A trap death's chain: the choice that set the trap, the one that opened the card and the one that killed, with times.
  it("explains a trap death with a timed chain", () => {
    const chain = deathChain(mini, ["left", "left", "left"]);
    expect(chain.map((item) => `${item.time} ${item.text.en}`)).toEqual([
      "10:00 heated oil",
      "11:00 answered",
      "12:00 poured water",
    ]);
  });

  // A meter death's chain: the choices that lowered that meter.
  it("explains a meter death with the choices that drained it", () => {
    const chain = deathChain(mini, ["left", "left", "right"]);
    expect(chain.map((item) => item.text.en)).toEqual(["panicked"]);
  });

  // In a real chapter too, every death is explained by a chain.
  it.each(chapters.map((story) => [story.id, story] as const))(
    "explains every death of %s with a chain",
    (id, story) => {
      const path = Object.keys(allPaths).find((key) => key.endsWith(`/${id}.txt`))!;
      for (const line of allPaths[path].trim().split("\n").slice(0, 500)) {
        const [choices, ending] = line.split(" ");
        if (story.endings.find((item) => item.id === ending)?.won) continue;
        const sides = [...choices].map((letter) => (letter === "L" ? "left" : "right") as Side);
        expect(deathChain(story, sides).length, line).toBeGreaterThan(0);
      }
    },
  );

  it("treats missing flags as false", () => {
    // Expected false, no flag: holds.
    expect(holds({ emily: false }, {})).toBe(true);
    // Expected true, no flag: does not hold.
    expect(holds({ emily: true }, {})).toBe(false);
  });

  // The state must pick the text variant.
  it("picks the variant text when its condition holds", () => {
    // The smallest card.
    const card = {
      text: text("normal"),
      variants: [{ when: { warned: true }, text: text("warned") }],
    } as unknown as Card;
    // If the condition holds, the variant.
    expect(cardText(card, { warned: true }).en).toBe("warned");
    // Otherwise the normal text.
    expect(cardText(card, {}).en).toBe("normal");
  });

  // A choice's result must also be able to change with earlier choices. If Emily is with you, she pulls you back.
  it("picks the after text that matches earlier choices", () => {
    const choice = {
      after: text("missed"),
      variants: [{ when: { emily: true }, text: text("pulled back") }],
    } as unknown as Choice;
    expect(afterText(choice, { emily: true })?.en).toBe("pulled back");
    expect(afterText(choice, {})?.en).toBe("missed");
    expect(afterText({} as Choice, {})).toBeNull();
  });

  // The time must turn into the right point on the day bar.
  it("converts the clock to day progress", () => {
    // The chapter's start.
    expect(dayProgress("08:00", "08:00")).toBe(0);
    // In a chapter that starts in the morning, 16:00 is halfway.
    expect(dayProgress("16:00", "08:00")).toBe(0.5);
    // In a chapter that starts in the evening, 22:00 is halfway too.
    expect(dayProgress("22:00", "20:00")).toBe(0.5);
  });
});

// Rewinding: a run replayed up to a card is the same run, choice by choice.
describe("replay", () => {
  it.each(chapters.map((story) => [story.id, story] as const))(
    "rebuilds every moment of %s from its choices",
    (id, story) => {
      const path = Object.keys(allPaths).find((key) => key.endsWith(`/${id}.txt`))!;
      for (const line of allPaths[path].trim().split("\n").slice(0, 200)) {
        const sides = [...line.split(" ")[0]].map(
          (letter) => (letter === "L" ? "left" : "right") as Side,
        );
        let state = newGame(story);
        sides.forEach((side, i) => {
          expect(replay(story, sides.slice(0, i)), line).toEqual(state);
          state = choose(story, state, side);
        });
        expect(replay(story, sides).endingId, line).toBe(line.split(" ")[1]);
      }
    },
  );
});
