import { holds } from "./engine";
import type { GameState, Language, Story } from "./types";
import { HALLUCINATIONS } from "../i18n/whispers";

// A death line: one of the chapter's deaths, or a general line.
export type Omen = { ending: string } | { generic: number };

// Chance of telling the truth when a death is close. The rest misleads.
const TRUTH = 0.4;

// Deaths that are really close right now.
export function armedEndings(story: Story, state: GameState): string[] {
  // Do not count the same death twice.
  const armed = new Set<string>();
  // The card's place: a meter death depends on it.
  const place = story.cards[state.index]?.place ?? "home";
  // The death of a meter at its end.
  for (const meter of story.meters) {
    if (state.meters[meter.id] <= 1) armed.add(meter.endings[place]);
  }
  // Deadly choices on the cards ahead.
  story.cards.slice(state.index).forEach((card, offset) => {
    for (const choice of [card.left, card.right]) {
      for (const death of choice.deaths ?? []) {
        // A conditional death: a trap set by earlier choices.
        const conditional = Object.keys(death.when ?? {}).length > 0;
        // Count unconditional deaths only on the current card, otherwise everything looks close.
        if ((offset === 0 || conditional) && holds(death.when, state.flags))
          armed.add(death.ending);
      }
    }
  });
  return [...armed];
}

// The chapter's deaths that have a line.
export function knownOmens(story: Story): string[] {
  return story.endings.filter((ending) => !ending.won && ending.omen).map((ending) => ending.id);
}

// Picks the next line. known: deaths that have a line.
export function pickOmen(
  story: Story,
  state: GameState,
  known: string[],
  previous: Omen | null,
  random: () => number = Math.random,
): Omen {
  // The same line must not come twice in a row.
  const fresh = (list: string[]) =>
    list.filter((id) => !(previous && "ending" in previous && previous.ending === id));
  // A random item from a list.
  const any = (list: string[]) => list[Math.floor(random() * list.length)];
  // Sometimes the truth: one of the deaths that are close.
  const armed = fresh(armedEndings(story, state).filter((id) => known.includes(id)));
  if (armed.length > 0 && random() < TRUTH) return { ending: any(armed) };
  // Most of the time any death of the chapter. It may be true or false.
  const all = fresh(known);
  if (all.length > 0) return { ending: any(all) };
  // If the chapter has no lines, a general line.
  return { generic: Math.floor(random() * 1000) };
}

// The line's text in the chosen language.
export function omenText(story: Story, omen: Omen, language: Language): string {
  // The chapter's own line.
  if ("ending" in omen) {
    const line = story.endings.find((ending) => ending.id === omen.ending)?.omen;
    if (line) return line[language];
  }
  // A general line.
  const lines = HALLUCINATIONS[language];
  return lines[("generic" in omen ? omen.generic : 0) % lines.length];
}
