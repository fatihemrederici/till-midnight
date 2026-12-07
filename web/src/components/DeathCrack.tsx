// The moment of death: every sound stops, the phone's glass breaks and the clock freezes in red.
import { useEffect, useState } from "react";
import { setDrone, setHeartbeat } from "../audio/ambience";
import { glassBreak } from "../audio/glass";
import { vibrate } from "../audio/haptics";
import { stopMoods } from "../audio/moods";
import { stopScore } from "../audio/score";
import { BrokenGlass } from "./Glass";

// How long the broken glass stays before the death screen opens.
export const CRACK_MS = 2100;
// A moment of silence before the glass breaks.
const SILENCE_MS = 140;

// The crack of one death: its pattern and the second the clock stopped at.
export type Breakage = { seed: number; seconds: string };

// A new crack for a new death.
export function newBreakage(): Breakage {
  return {
    seed: Math.floor(Math.random() * 2 ** 31),
    seconds: String(Math.floor(Math.random() * 60)).padStart(2, "0"),
  };
}

export function DeathCrack({ time, breakage }: { time: string; breakage: Breakage }) {
  const [broken, setBroken] = useState(false);
  const [size] = useState(() => ({ width: window.innerWidth, height: window.innerHeight }));

  useEffect(() => {
    // Silence first.
    stopScore(0.02);
    stopMoods();
    setHeartbeat(0);
    setDrone(0);
    // Then the glass, and the whole screen jolts.
    const timer = window.setTimeout(() => {
      setBroken(true);
      glassBreak();
      vibrate([30, 20, 120]);
      document
        .querySelector(".app")
        ?.animate(
          [
            { transform: "translate(0, 0)" },
            { transform: "translate(-7px, 4px)" },
            { transform: "translate(5px, -3px)" },
            { transform: "translate(-2px, 1px)" },
            { transform: "translate(0, 0)" },
          ],
          { duration: 220, easing: "ease-out" },
        );
    }, SILENCE_MS);
    return () => window.clearTimeout(timer);
  }, []);

  if (!broken) return <div className="crack" aria-hidden="true" />;
  return (
    <div className="crack" data-broken="true" aria-hidden="true">
      <BrokenGlass seed={breakage.seed} width={size.width} height={size.height} />
      <p className="crack-time">
        {time}
        <small>:{breakage.seconds}</small>
      </p>
    </div>
  );
}
