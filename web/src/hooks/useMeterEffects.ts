import { useEffect, useRef, useState } from "react";
import { type Level, setRinging, stopMoods } from "../audio/moods";
import { type Omen, knownOmens, pickOmen } from "../game/omens";
import { STATIC_MS } from "../components/TvStatic";
import type { GameState, Story } from "../game/types";

// The meter value where the effects start.
const EFFECT_LIMIT = 2;
// When Mind drops: one line after the result sentence is read.
const DROP_DELAY_MS = 900;
const DROP_HOLD_MS = 900;
// When Mind is at 1: a short line every five seconds. Kept short so the card stays readable.
const OMEN_EVERY_MS = 5000;
const OMEN_HOLD_MS = 800;
// The text changes in the middle of the static, so the change is not seen.
const SWAP_MS = 110;
// The lying clock: sometimes, between two lines.
const LIE_AT_MS = 2500;
const LIE_MS = 450;
const LIE_CHANCE = 0.35;

// Strength of the lasting effect: turns on when the meter drops to 1.
function levelOf(state: GameState, meter: string): Level {
  return state.meters[meter] <= 1 ? 1 : 0;
}

// The visible static: id is new each time, sound hisses on the way in.
export type StaticBurst = { id: number; sound: boolean };

// The on-screen and audio effects of meters running out. Every chapter has the same two meters: mind and body.
export function useMeterEffects(story: Story, state: GameState) {
  // Strength of the lasting effects.
  const mind = levelOf(state, "mind");
  const body = levelOf(state, "body");

  // A one-off blink: plays again when the counter changes.
  const [blink, setBlink] = useState({ count: 0, deep: false });
  // The death line shown, the static over the text, and the lying clock.
  const [omen, setOmen] = useState<Omen | null>(null);
  const [burst, setBurst] = useState<StaticBurst | null>(null);
  const [clockLie, setClockLie] = useState(false);
  // The previous meters, to see what dropped.
  const previous = useRef(state.meters);
  // So timers read the latest state.
  const latest = useRef(state);
  latest.current = state;
  // The last line, so the same one never comes twice in a row.
  const lastOmen = useRef<Omen | null>(null);
  // A running number for each static.
  const burstId = useRef(0);

  // Text static and the card briefly turning into another line.
  const hallucinate = (timers: number[], start: number, hold: number) => {
    // The static starts, the text changes under it, the static lifts.
    const glitch = (at: number, sound: boolean, change: () => void) => {
      timers.push(
        window.setTimeout(() => setBurst({ id: ++burstId.current, sound }), at),
        window.setTimeout(change, at + SWAP_MS),
        window.setTimeout(() => setBurst(null), at + STATIC_MS),
      );
    };
    // In: the new line is picked at that moment, so it knows the latest state.
    glitch(start, true, () => {
      const next = pickOmen(story, latest.current, knownOmens(story), lastOmen.current);
      lastOmen.current = next;
      setOmen(next);
    });
    // Back: the card's own text.
    glitch(start + hold, false, () => setOmen(null));
  };

  // Set the sounds by strength.
  useEffect(() => setRinging(mind), [mind]);
  // Silence everything when leaving the game screen.
  useEffect(() => stopMoods, []);

  // When the meters change, start the drop effects.
  useEffect(() => {
    // Did a meter just drop? The effects run only when a meter goes to 2 or below.
    const dropped = (meter: string) =>
      state.meters[meter] < previous.current[meter] && state.meters[meter] <= EFFECT_LIMIT;
    // Waiting timers.
    const timers: number[] = [];
    // Body: the eye closes once and opens. Deeper as the end gets closer.
    if (dropped("body")) {
      setBlink((current) => ({ count: current.count + 1, deep: state.meters.body <= 1 }));
    }
    // Mind: the card text briefly turns into a death line.
    if (dropped("mind")) hallucinate(timers, DROP_DELAY_MS, DROP_HOLD_MS);
    previous.current = state.meters;
    // If a new card comes, the old waiting ones are cancelled.
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      setOmen(null);
      setBurst(null);
    };
    // Run only when the meters change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.meters]);

  // When Mind is at 1: a death line every five seconds, and in between the clock sometimes lies.
  // When a new card comes, the timer starts over, so no line appears as soon as the player starts reading.
  useEffect(() => {
    // If Mind is fine, nothing.
    if (mind === 0) return;
    // Waiting timers.
    const timers: number[] = [];
    const cycle = () => {
      hallucinate(timers, 0, OMEN_HOLD_MS);
      if (Math.random() < LIE_CHANCE) {
        timers.push(
          window.setTimeout(() => setClockLie(true), LIE_AT_MS),
          window.setTimeout(() => setClockLie(false), LIE_AT_MS + LIE_MS),
        );
      }
    };
    const interval = window.setInterval(cycle, OMEN_EVERY_MS);
    return () => {
      window.clearInterval(interval);
      timers.forEach((timer) => window.clearTimeout(timer));
      setOmen(null);
      setBurst(null);
      setClockLie(false);
    };
    // Set up again when Mind or the card changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mind, state.index]);

  // Return what the screen needs.
  return { mind, body, blink, omen, burst, clockLie };
}
