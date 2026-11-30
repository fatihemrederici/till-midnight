// Checks that the static chapters of the demo build match the chapter files.
// If this fails, a chapter changed after the last export. Start the server and run: npm run export:demo

import { describe, expect, it } from "vitest";
import type { Story, StorySummary } from "../game/types";
import order from "../../../stories/chapters.json";
import demoList from "../../public/demo/stories.json";

// Chapter rules and English text, straight from the chapter folders.
const rules = import.meta.glob("../../../stories/*/story.json", { eager: true, import: "default" });
const english = import.meta.glob("../../../stories/*/en.json", { eager: true, import: "default" });
// The exported chapters.
const exported = import.meta.glob("../../public/demo/stories/*.json", { eager: true, import: "default" });

type Rules = { cards: { id: string; time: string; image?: string; when?: object }[]; endings: { id: string }[] };
type English = { cards: Record<string, { text: string }>; endings: Record<string, { title: string }> };

const file = (all: Record<string, unknown>, id: string, name: string) =>
  all[Object.keys(all).find((path) => path.endsWith(`/${id}/${name}`) || path.endsWith(`/${id}.json`))!];

describe("demo export", () => {
  it("has every chapter, in order", () => {
    expect((demoList as StorySummary[]).map((chapter) => chapter.id)).toEqual(order.chapters);
  });

  for (const id of order.chapters) {
    it(`is up to date for ${id}`, () => {
      const story = file(exported, id, "") as Story;
      const source = file(rules, id, "story.json") as Rules;
      const text = file(english, id, "en.json") as English;
      expect(story, `No export for ${id}`).toBeDefined();
      // Same cards in the same order, with the same times, conditions and photos.
      expect(story.cards.map((card) => [card.id, card.time, card.image ?? null])).toEqual(
        source.cards.map((card) => [card.id, card.time, card.image ?? null]),
      );
      // Same endings.
      expect(story.endings.map((ending) => ending.id)).toEqual(source.endings.map((ending) => ending.id));
      // Same English text.
      for (const card of story.cards) expect(card.text.en).toBe(text.cards[card.id].text);
      for (const ending of story.endings) expect(ending.title.en).toBe(text.endings[ending.id].title);
    });
  }
});
