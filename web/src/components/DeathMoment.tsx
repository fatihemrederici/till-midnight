// The moment of death. Every sound stops, then the screen breaks: in 3D, into thick pieces of
// glass that crack and fall away, with the sound of breaking glass. Where 3D cannot run (no WebGL,
// or less motion wanted) the picture instead freezes grey after a hard flash and a dull hit.
// Either way the clock then stops in red.
import { useEffect, useRef, useState } from "react";
import { setDrone, setHeartbeat } from "../audio/ambience";
import { vibrate } from "../audio/haptics";
import { stopMoods } from "../audio/moods";
import { loadSample, playSample } from "../audio/samples";
import { stopScore } from "../audio/score";
import { sfx } from "../audio/sfx";
import { drawScreen } from "../fx/snapshot";

// How long the moment stays before the death screen opens, without and with the 3D glass.
export const MOMENT_MS = 1900;
const SHATTER_MS = 3000;
// A breath of silence before the hit.
const SILENCE_MS = 160;
// When the red clock appears over the fallen glass.
const CLOCK_AFTER_GLASS_MS = 2150;
const GLASS_SOUND = "/audio/sfx/glass.mp3";

// The 3D glass lives in its own file with three.js, loaded in the background during play.
type ShatterModule = typeof import("../fx/shatter");
let shatterModule: ShatterModule | null = null;
let loading: Promise<void> | null = null;

// Whether the 3D glass can play on this device.
function wantsGlass(): boolean {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if (document.documentElement.dataset.effects === "low") return false;
  try {
    const probe = document.createElement("canvas");
    return !!(probe.getContext("webgl2") || probe.getContext("webgl"));
  } catch {
    return false;
  }
}

// Loads the 3D glass and its sound while the player is still playing.
export function prepareDeath(): void {
  if (loading || !wantsGlass()) return;
  loading = import("../fx/shatter")
    .then((module) => {
      if (module.prepareShatter()) shatterModule = module;
      void loadSample(GLASS_SOUND);
    })
    .catch(() => undefined);
}

// How long the coming death moment lasts.
export function momentLength(): number {
  return shatterModule && wantsGlass() ? SHATTER_MS : MOMENT_MS;
}

// One death: the second the clock stopped at, shown again on the death screen.
export type DeathMoment = { seconds: string };

export function newMoment(): DeathMoment {
  return { seconds: String(Math.floor(Math.random() * 60)).padStart(2, "0") };
}

export function DeathMomentOverlay({ time, moment }: { time: string; moment: DeathMoment }) {
  const [hit, setHit] = useState(false);
  const [glass, setGlass] = useState(false);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    stopScore(0.02);
    stopMoods();
    setHeartbeat(0);
    setDrone(0);
    const timers: number[] = [];
    let stop: (() => void) | null = null;

    // The 3D glass, when it is ready.
    const broken =
      shatterModule && wantsGlass()
        ? shatterModule.shatter(drawScreen(), Math.floor(Math.random() * 2 ** 30))
        : null;
    if (broken && stage.current) {
      stage.current.appendChild(broken.canvas);
      stop = broken.stop;
      setGlass(true);
      document.querySelector(".app")?.setAttribute("data-glass", "true");
      timers.push(
        window.setTimeout(() => {
          void playSample(GLASS_SOUND, 0.95);
          sfx.phoneDrop();
          vibrate([40, 30, 220]);
        }, SILENCE_MS),
        window.setTimeout(() => setHit(true), CLOCK_AFTER_GLASS_MS),
      );
    } else {
      timers.push(
        window.setTimeout(() => {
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
        }, SILENCE_MS),
      );
    }
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      stop?.();
      document.querySelector(".app")?.removeAttribute("data-glass");
    };
  }, []);

  return (
    <div className="moment" data-hit={hit} data-glass={glass} aria-hidden="true">
      <div className="moment-stage" ref={stage} />
      {hit && (
        <p className="moment-time">
          {time}
          <small>:{moment.seconds}</small>
        </p>
      )}
    </div>
  );
}
