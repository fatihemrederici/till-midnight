import { toMinutes } from "./clock";
import type { Card, ChainStep, Choice, Condition, GameState, Side, Story, Text } from "./types";

// Does the condition hold? A flag never set counts as false. No condition means true.
export function holds(condition: Condition | undefined, flags: Condition): boolean {
  // No condition.
  if (!condition) return true;
  // Is every flag at its expected value?
  return Object.entries(condition).every(([flag, value]) => (flags[flag] ?? false) === value);
}

// Finds the first card from index from whose condition holds. -1 if none.
function nextCard(story: Story, flags: Condition, from: number): number {
  for (let i = from; i < story.cards.length; i++) {
    if (holds(story.cards[i].when, flags)) return i;
  }
  // No cards left.
  return -1;
}

// Starts a new game.
export function newGame(story: Story): GameState {
  return {
    flags: {},
    meters: { ...story.start },
    index: nextCard(story, {}, 0),
    endingId: null,
    after: null,
    choices: [],
  };
}

// The card in front of the player.
export function currentCard(story: Story, state: GameState): Card {
  return story.cards[state.index];
}

// The death this choice triggers in this state. undefined if none.
function deathOf(choice: Choice, flags: Condition) {
  // The first death that holds wins.
  return choice.deaths?.find((death) => holds(death.when, flags));
}

// Applies a choice and returns the new state. The old state does not change.
export function choose(story: Story, state: GameState, side: Side): GameState {
  // The current card and choice.
  const card = currentCard(story, state);
  const choice = card[side];
  // Add to the list of choices.
  const choices = [...state.choices, side];

  // The death condition looks at the state before the choice's flags are added.
  const death = deathOf(choice, state.flags);
  if (death) return { ...state, choices, endingId: death.ending, after: null };

  // Flags and meters.
  const flags = { ...state.flags, ...choice.set };
  const meters = { ...state.meters };
  for (const [meter, change] of Object.entries(choice.effects ?? {})) {
    // Keep it between 0 and the maximum.
    meters[meter] = Math.min(story.maxMeter, Math.max(0, meters[meter] + change));
  }

  // The first meter that hits zero ends the game based on this card's place.
  const empty = story.meters.find((meter) => meters[meter.id] <= 0);
  if (empty) {
    return {
      flags,
      meters,
      index: state.index,
      choices,
      endingId: empty.endings[card.place],
      after: null,
    };
  }
  // The next card. If none, midnight was reached.
  const index = nextCard(story, flags, state.index + 1);
  if (index < 0) {
    const win = story.endings.find((ending) => ending.won && holds(ending.when, flags));
    return { flags, meters, index, choices, endingId: win ? win.id : null, after: null };
  }
  // The game goes on.
  return { flags, meters, index, choices, endingId: null, after: afterText(choice, state.flags) };
}

// Plays the given choices from the start and returns the state they lead to.
// Rewinding to an earlier card uses it, so the run continues exactly as it was at that moment.
export function replay(story: Story, choices: Side[]): GameState {
  return choices.reduce((state, side) => choose(story, state, side), newGame(story));
}

// The choice's result: the first variant matching the flags before the choice, otherwise the normal text.
export function afterText(choice: Choice, flags: Condition): Text | null {
  const variant = choice.variants?.find((item) => holds(item.when, flags));
  return variant ? variant.text : (choice.after ?? null);
}

// The card's current text: the first variant whose condition holds, otherwise the normal text.
export function cardText(card: Card, flags: Condition): Text {
  const variant = card.variants?.find((item) => holds(item.when, flags));
  return variant ? variant.text : card.text;
}

// One step of a choice in this run.
type Step = { card: Card; choice: Choice; flags: Condition };

// How many steps the chain shows for a meter death.
const METER_CHAIN = 4;

// The chain on the death screen. Replays the run and finds the choices that led to death, with their times.
// Trap death: the choices that set the flags in the death's condition, those that set their cards' conditions, and the last choice.
// Meter death: the last choices that lowered that meter.
export function deathChain(story: Story, choices: Side[]): ChainStep[] {
  // Replay the run from the start and record each step.
  const steps: Step[] = [];
  let state = newGame(story);
  for (const side of choices) {
    const card = currentCard(story, state);
    steps.push({ card, choice: card[side], flags: state.flags });
    state = choose(story, state, side);
  }
  // No death, no chain.
  const ending = story.endings.find((item) => item.id === state.endingId);
  const last = steps[steps.length - 1];
  if (!ending || ending.won || !last) return [];
  // Turns a step into a chain line.
  const line = (step: Step): ChainStep => ({
    time: step.card.time,
    text: step.choice.past,
    card: step.card,
    flags: step.flags,
  });

  // Is it a meter death?
  const meter = story.meters.find((item) => Object.values(item.endings).includes(ending.id));
  if (meter) {
    // The choices that lowered the meter, from the end.
    const lowering = steps.filter((step) => (step.choice.effects?.[meter.id] ?? 0) < 0);
    return lowering.slice(-METER_CHAIN).map(line);
  }

  // Trap death: the flags needed, from the killing rule and the card's condition.
  const rule = deathOf(last.choice, last.flags);
  const seen = new Set<string>();
  const queue: string[] = [];
  // Adds the flags that must be true in a condition to the queue.
  const need = (condition?: Condition) =>
    Object.entries(condition ?? {}).forEach(([flag, value]) => {
      if (value && !seen.has(flag)) {
        seen.add(flag);
        queue.push(flag);
      }
    });
  need(rule?.when);
  need(last.card.when);
  // Indexes of the steps that go into the chain.
  const picked = new Set<number>();
  // Until no flags are left in the queue.
  while (queue.length > 0) {
    const flag = queue.pop()!;
    // The step that last made this flag true.
    for (let i = steps.length - 2; i >= 0; i--) {
      if (steps[i].choice.set?.[flag] !== true) continue;
      if (!picked.has(i)) {
        picked.add(i);
        // If that card also depends on a condition, its cause joins the chain too.
        need(steps[i].card.when);
      }
      break;
    }
  }
  // The chain in time order, with the killing choice last.
  return [...picked]
    .sort((a, b) => a - b)
    .map((i) => line(steps[i]))
    .concat(line(last));
}

// A death the player just escaped: the other side of the card would have killed them right now,
// because of a trap they had already set. Deaths that kill without any trap do not count.
// cause: the earlier choice that set the trap, with its card, so the player sees why.
export type Escape = {
  ending: string;
  time: string;
  card: Card;
  side: Side;
  cause: { card: Card; side: Side } | null;
};

// The death the other side of this card would have caused now, if a set trap made it possible.
export function escapeOf(story: Story, state: GameState, side: Side): Escape | null {
  const card = currentCard(story, state);
  const other: Side = side === "left" ? "right" : "left";
  const death = deathOf(card[other], state.flags);
  const trapped = Object.values(death?.when ?? {}).some((value) => value === true);
  if (!death || !trapped) return null;
  return {
    ending: death.ending,
    time: card.time,
    card,
    side,
    cause: causeOf(story, state, death.when!),
  };
}

// The most recent earlier choice that made one of the condition's flags true.
function causeOf(
  story: Story,
  state: GameState,
  when: Condition,
): { card: Card; side: Side } | null {
  const setBy = new Map<string, { card: Card; side: Side }>();
  let run = newGame(story);
  for (const side of state.choices) {
    const card = currentCard(story, run);
    for (const [flag, value] of Object.entries(card[side].set ?? {})) {
      if (value === true) setBy.set(flag, { card, side });
    }
    run = choose(story, run, side);
  }
  const causes = Object.entries(when)
    .filter(([, value]) => value === true)
    .map(([flag]) => setBy.get(flag))
    .filter((cause) => cause !== undefined);
  return causes.sort((a, b) => toMinutes(b.card.time) - toMinutes(a.card.time))[0] ?? null;
}

// Every death escaped on the way through a run, in order.
export function escapesOf(story: Story, choices: Side[]): Escape[] {
  const found: Escape[] = [];
  let state = newGame(story);
  for (const side of choices) {
    if (state.endingId || state.index < 0) break;
    const escape = escapeOf(story, state, side);
    state = choose(story, state, side);
    if (escape && !state.endingId) found.push(escape);
  }
  return found;
}
