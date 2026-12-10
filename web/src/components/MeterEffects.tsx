import { useEffect, useRef } from "react";
import { onBeat } from "../audio/ambience";
import { sfx } from "../audio/sfx";

// The animation's length and which sound plays at which moment. The ratios match the keyframes in effects.css.
type Timeline = { ms: number; sounds: [number, () => void][] };
// Dozing: 50% starts getting heavy, 76% closes, 82% snaps open, 90.5% blinks fast.
const DOZE: Timeline = {
  ms: 6000,
  sounds: [
    [0.5, sfx.exhale],
    [0.76, sfx.lidClose],
    [0.82, sfx.gasp],
    [0.905, sfx.lidClose],
  ],
};
// A single blink: closes at 35%.
const ONCE: Timeline = { ms: 450, sounds: [[0.33, sfx.lidClose]] };
// A deep blink: closes at 25%, starts to open with a flutter at 50%.
const DEEP: Timeline = {
  ms: 1700,
  sounds: [
    [0.25, sfx.lidClose],
    [0.5, sfx.gasp],
  ],
};

// Ties the sounds to the animation's own clock: each new round schedules that round's sounds.
// That way the sound and the eyelids always line up and never drift like a separate timer.
function useLidSounds(timeline: Timeline) {
  // Waiting sounds.
  const timers = useRef<number[]>([]);
  // Cancel what is waiting when the component goes away.
  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);
  // A round started: schedule its sounds.
  const play = () => {
    timers.current = timeline.sounds.map(([at, sound]) =>
      window.setTimeout(sound, at * timeline.ms),
    );
  };
  // The animation's first start and every new round.
  return { onAnimationStart: play, onAnimationIteration: play };
}

// Eyelids: the top lid comes most of the way down, the bottom lid rises a little.
// When closed, light leaking through the lids looks red.
function Lids() {
  return (
    <>
      <i className="lid upper" />
      <i className="lid lower" />
      <i className="lid-glow" />
    </>
  );
}

// When Body is at 1, the eyes grow heavy: they close slowly, snap open, sometimes blink fast.
export function Eyelids({ level }: { level: number }) {
  // Sound in step with the animation.
  const sounds = useLidSounds(DOZE);
  // No effect, nothing to draw.
  if (level === 0) return null;
  return (
    <div className="eyelids loop" data-level={level} aria-hidden="true" {...sounds}>
      <Lids />
    </div>
  );
}

// When Body drops, the eyes blink once. deep: a heavy close and a fluttering open.
export function Blink({ count, deep }: { count: number; deep: boolean }) {
  // No drop yet.
  if (count === 0) return null;
  // When key changes, the animation and sounds play again from the start.
  return <OneBlink key={count} deep={deep} />;
}

// A single blink and its sound.
function OneBlink({ deep }: { deep: boolean }) {
  // Sound in step with the animation.
  const sounds = useLidSounds(deep ? DEEP : ONCE);
  return (
    <div className="eyelids once" data-deep={deep} aria-hidden="true" {...sounds}>
      <Lids />
    </div>
  );
}

// When Body is low, the screen edges pulse with the heartbeat: lub-dub.
export function HeartPulse({ active }: { active: boolean }) {
  // The pulsing layer.
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // No effect, no listening.
    if (!active) return;
    // No pulsing for people who prefer less motion.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // A two-beat glow on every beat. The second beat lands with the second tone of the sound.
    return onBeat(() =>
      layer.current?.animate(
        [
          { opacity: 0 },
          { opacity: 0.95, offset: 0.1 },
          { opacity: 0.25, offset: 0.28 },
          { opacity: 0.7, offset: 0.36 },
          { opacity: 0 },
        ],
        { duration: 560, easing: "ease-out" },
      ),
    );
  }, [active]);

  // No effect, nothing to draw.
  if (!active) return null;
  return <div className="heart-pulse" ref={layer} aria-hidden="true" />;
}
