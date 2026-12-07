// Phone notifications: each one belongs to a real card, is written in every language,
// and only shows when its flags hold.
import { describe, expect, it } from "vitest";
import { pingFor } from "../components/Pings";
import { crackGeometry } from "../components/Glass";
import { PINGS } from "./pings";

const rules = import.meta.glob("../../../stories/*/story.json", { eager: true, import: "default" });
type Rules = { cards: { id: string; left: { set?: object }; right: { set?: object } }[] };
const chapter = (id: string) =>
  rules[Object.keys(rules).find((path) => path.endsWith(`/${id}/story.json`))!] as Rules;

describe("phone notifications", () => {
  for (const [storyId, pings] of Object.entries(PINGS)) {
    const story = chapter(storyId);

    it(`belong to real cards and real flags in ${storyId}`, () => {
      expect(story).toBeDefined();
      const cards = new Set(story.cards.map((card) => card.id));
      const flags = new Set(
        story.cards.flatMap((card) => [
          ...Object.keys(card.left.set ?? {}),
          ...Object.keys(card.right.set ?? {}),
        ]),
      );
      for (const ping of pings) {
        expect(cards, ping.card).toContain(ping.card);
        for (const flag of Object.keys(ping.when ?? {})) expect(flags, flag).toContain(flag);
      }
    });

    it(`are written in every language in ${storyId}`, () => {
      for (const ping of pings) {
        for (const language of ["en", "tr", "pl"] as const) {
          expect(ping.from[language], ping.card).toBeTruthy();
          if (ping.kind !== "call" && ping.kind !== "missed") {
            expect(ping.text?.[language], ping.card).toBeTruthy();
          }
        }
      }
    });
  }

  it("show only when their flags hold", () => {
    expect(pingFor("first-day", "cafe", { noKeys: true })?.kind).toBe("message");
    expect(pingFor("first-day", "cafe", {})).toBeNull();
    expect(pingFor("first-day", "sirens", {})?.kind).toBe("news");
    expect(pingFor("no-such-chapter", "sirens", {})).toBeNull();
  });
});

describe("broken glass", () => {
  it("is the same crack for the same seed and stays near the screen", () => {
    const one = crackGeometry(42, 390, 844);
    expect(crackGeometry(42, 390, 844)).toEqual(one);
    expect(crackGeometry(43, 390, 844)).not.toEqual(one);
    expect(one.lines.length).toBeGreaterThan(30);
    for (const line of one.lines) {
      for (const [x, y] of line.points) {
        expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
        expect(x).toBeGreaterThan(-900);
        expect(y).toBeLessThan(844 + 900);
      }
    }
  });
});
