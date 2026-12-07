// The moment of death: every sound stops, a hard flash and a dull hit, the picture freezes grey
// and the clock stops in red. In the silence after it, the ears ring.
import { useEffect, useState } from "react";
import { setDrone, setHeartbeat } from "../audio/ambience";
import { vibrate } from "../audio/haptics";
import { stopMoods } from "../audio/moods";
import { stopScore } from "../audio/score";
import { sfx } from "../audio/sfx";

// How long the frozen moment stays before the death screen opens.
export const MOMENT_MS = 1900;
// A breath of silence before the hit.
const SILENCE_MS = 160;

// One death: the second the clock stopped at, shown again on the death screen.
export type DeathMoment = { seconds: string };

export function newMoment(): DeathMoment {
  return { seconds: String(Math.floor(Math.random() * 60)).padStart(2, "0") };
}

export function DeathMomentOverlay({ time, moment }: { time: string; moment: DeathMoment }) {
  const [hit, setHit] = useState(false);

  useEffect(() => {
    stopScore(0.02);
    stopMoods();
    setHeartbeat(0);
    setDrone(0);
    const timer = window.setTimeout(() => {
      setHit(true);
      sfx.impact();
      vibrate([60, 30, 200]);
      document
        .querySelector(".app")
        ?.animate(
          [
            { transform: "translate(0, 0)" },
            { transform: "translate(-9px, 5px)" },
            { transform: "translate(6px, -4px)" },
            { transform: "translate(-2px, 1px)" },
            { transform: "translate(0, 0)" },
          ],
          { duration: 260, easing: "ease-out" },
        );
    }, SILENCE_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="moment" data-hit={hit} aria-hidden="true">
      {hit && (
        <p className="moment-time">
          {time}
          <small>:{moment.seconds}</small>
        </p>
      )}
    </div>
  );
}
