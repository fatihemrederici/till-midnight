import { useEffect, useState } from "react";
import { setDrone } from "../audio/ambience";
import { sfx } from "../audio/sfx";
import { formatMinutes, toMinutes } from "../game/clock";

// How long the rewind lasts.
const REWIND_MS = 1100;

// Time rewinding: the clock runs back fast, then the game starts.
export function RewindScreen({
  from,
  to,
  onDone,
}: {
  from: string;
  to: string;
  onDone: () => void;
}) {
  // The minute shown on screen.
  const [now, setNow] = useState(toMinutes(from));

  useEffect(() => {
    // If reduced motion is on, skip at once.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onDone();
      return;
    }
    // Rewind sound.
    sfx.rewind();
    setDrone(0.06);
    // Start time and clocks.
    const started = performance.now();
    const start = toMinutes(from);
    const end = toMinutes(to);
    // Update the clock every frame.
    let frame = requestAnimationFrame(function update(time) {
      const progress = Math.min(1, (time - started) / REWIND_MS);
      setNow(Math.round(start + (end - start) * progress * progress));
      if (progress < 1) frame = requestAnimationFrame(update);
      else onDone();
    });
    return () => cancelAnimationFrame(frame);
    // Run only when the screen opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="rewind">
      <div className="rewind-clock">{formatMinutes(now)}</div>
    </div>
  );
}
