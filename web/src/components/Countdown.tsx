// The countdown on a critical card: a red line burns down along the bottom of the screen while a
// clock ticks, faster at the end. When it runs out, the card goes the way panic would take it.
import { useEffect, useState } from "react";
import { heartbeatNow, setHeartbeat } from "../audio/ambience";
import { vibrate } from "../audio/haptics";
import { sfx } from "../audio/sfx";
import type { Timer } from "../game/timers";
import type { Language } from "../game/types";
import { UI } from "../i18n/ui";

// Time to take in the card before the countdown starts.
const GRACE_MS = 1400;
// The last seconds, when the ticking doubles and the screen starts to shake.
const HURRY_S = 3;

export function Countdown({
  timer,
  language,
  onTimeout,
}: {
  timer: Timer;
  language: Language;
  onTimeout: () => void;
}) {
  const [left, setLeft] = useState(timer.seconds);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    const before = heartbeatNow();
    const timers: number[] = [];
    const at = (ms: number, run: () => void) => timers.push(window.setTimeout(run, ms));
    at(GRACE_MS, () => {
      setRunning(true);
      setHeartbeat(620);
    });
    for (let second = 0; second < timer.seconds; second++) {
      const start = GRACE_MS + second * 1000;
      const remaining = timer.seconds - second;
      at(start, () => {
        setLeft(remaining);
        sfx.clockTick(second % 2 === 0, remaining <= HURRY_S);
        if (remaining <= HURRY_S) vibrate(20);
      });
      // In the last seconds the clock ticks twice as fast.
      if (remaining <= HURRY_S) at(start + 500, () => sfx.clockTick(second % 2 !== 0, true));
      if (remaining === HURRY_S) at(start, () => setHeartbeat(380));
    }
    at(GRACE_MS + timer.seconds * 1000, () => {
      setLeft(0);
      sfx.timeUp();
      onTimeout();
    });
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      setHeartbeat(before);
    };
    // A new countdown for every card; onTimeout belongs to that card.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timer]);

  return (
    <div
      className="countdown"
      data-running={running}
      data-hurry={running && left <= HURRY_S}
      role="timer"
      aria-label={`${UI.timeLeft[language]}: ${left}`}
    >
      <div
        className="countdown-line"
        style={{ animationDuration: `${timer.seconds}s`, animationDelay: `${GRACE_MS}ms` }}
      />
      <span className="countdown-number" aria-hidden="true">
        {left}
      </span>
    </div>
  );
}
