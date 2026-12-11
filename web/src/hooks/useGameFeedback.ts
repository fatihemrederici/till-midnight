import { useEffect, useRef, useState } from "react";
import { setDrone, setHeartbeat } from "../audio/ambience";
import { vibrate } from "../audio/haptics";
import { sfx } from "../audio/sfx";
import type { GameState, Story } from "../game/types";

// Danger level: the lower a meter, the higher it is.
export type Danger = "none" | "low" | "high";

// Danger level from the lowest meter.
function dangerOf(lowest: number): Danger {
  // 1 and below is high, 2 is low.
  return lowest <= 1 ? "high" : lowest === 2 ? "low" : "none";
}

// The trap sound comes after the clock tick.
const TRAP_DELAY_MS = 650;
// Sounds by danger. The heart is heard only when a meter is at its last point, so it means something.
const HEARTBEAT_MS = { none: 0, low: 0, high: 680 };
const DRONE_LEVEL = { none: 0.06, low: 0.1, high: 0.16 };

// Sounds that let the player feel the state: heartbeat, hum, hits.
// late: the last hour. The hum rises even when the meters are fine.
export function useGameFeedback(story: Story, state: GameState, cardId: string, late: boolean) {
  // The lowest meter.
  const lowest = Math.min(...story.meters.map((meter) => state.meters[meter.id]));
  // Danger level.
  const danger = dangerOf(lowest);
  // The previous card's meters and flags, to see what changed.
  const previous = useRef(state.meters);
  const previousFlags = useRef(state.flags);
  // Meters that just dropped. The counter restarts the animation when the same meter drops twice in a row.
  const [hit, setHit] = useState({ ids: [] as string[], count: 0 });

  // Heartbeat and hum by danger. In the last hour the hum rises.
  useEffect(() => {
    setHeartbeat(HEARTBEAT_MS[danger]);
    setDrone(DRONE_LEVEL[danger] + (late ? 0.05 : 0));
    return () => setHeartbeat(0);
  }, [danger, late]);

  // Entering the last hour: a distant bell.
  useEffect(() => {
    if (late) sfx.bell();
  }, [late]);

  // On every new card: the clock sound and meter feedback.
  useEffect(() => {
    sfx.tick();
    // If a hidden trap was set, a soft distant creak. It never says what.
    const trapped = story.traps.some((trap) => state.flags[trap] && !previousFlags.current[trap]);
    previousFlags.current = state.flags;
    if (trapped) window.setTimeout(sfx.trap, TRAP_DELAY_MS);
    // Meters that dropped and rose.
    const dropped = story.meters
      .filter((meter) => state.meters[meter.id] < previous.current[meter.id])
      .map((meter) => meter.id);
    const raised = story.meters.some(
      (meter) => state.meters[meter.id] > previous.current[meter.id],
    );
    previous.current = state.meters;
    // Make the drop felt: a hit, a vibration and a screen shake.
    if (dropped.length > 0) {
      sfx.thud();
      vibrate(50);
      setHit((current) => ({ ids: dropped, count: current.count + 1 }));
    } else if (raised) {
      // A rise is like a small breath.
      sfx.relief();
    }
    // Run only when the card changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardId]);

  // Return what the screen needs.
  return { danger, hit };
}
