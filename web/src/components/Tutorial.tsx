// First-game tutorial: the screen darkens and one part of the game lights up at a time.
import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import type { Language } from "../game/types";
import { TUTORIAL } from "../i18n/tutorial";

export type TutorialStep = {
  // CSS selector of the part of the screen to light up.
  target: string;
  text: string;
  // A moving finger shows how to swipe.
  hand?: boolean;
};

type Box = { top: number; left: number; width: number; height: number };

// Space around the lit part, in pixels.
const PAD = 8;
// Widest the tip gets. Must match .tour-tip in tutorial.css.
const TIP_WIDTH = 460;

// Where a part of the screen is right now.
function measure(selector: string): Box | null {
  const element = document.querySelector(selector);
  if (!element) return null;
  const rect = element.getBoundingClientRect();
  return {
    top: rect.top - PAD,
    left: rect.left - PAD,
    width: rect.width + PAD * 2,
    height: rect.height + PAD * 2,
  };
}

export function Tutorial({
  steps,
  language,
  onDone,
}: {
  steps: TutorialStep[];
  language: Language;
  onDone: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const step = steps[index];
  const last = index === steps.length - 1;

  const next = useCallback(() => (last ? onDone() : setIndex((i) => i + 1)), [last, onDone]);

  // Follow the lit part when the step changes or the window is resized.
  useLayoutEffect(() => {
    const update = () => setBox(measure(step.target));
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [step.target]);

  // Keyboard: Enter or the right arrow go on, Escape skips the whole tutorial.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Enter" || event.key === "ArrowRight") next();
      if (event.key === "Escape") onDone();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, onDone]);

  // The tip goes under the lit part if there is room, otherwise above it,
  // and stays as close to it sideways as the screen allows.
  const below = box ? box.top + box.height + 190 < window.innerHeight : true;
  const half = Math.min(TIP_WIDTH, window.innerWidth - 32) / 2;
  const center = box
    ? Math.min(Math.max(box.left + box.width / 2, half + 16), window.innerWidth - half - 16)
    : window.innerWidth / 2;
  const tipStyle = box
    ? below
      ? { top: box.top + box.height + 14, left: center }
      : { bottom: window.innerHeight - box.top + 14, left: center }
    : { top: "40%", left: center };

  return (
    <div className="tour" role="dialog" aria-modal="true" aria-label={TUTORIAL.howToPlay[language]}>
      {box && (
        <div
          className="tour-hole"
          style={{
            top: box.top,
            left: box.left,
            width: box.width,
            height: box.height,
          }}
        >
          {step.hand && (
            <span className="tour-hand" aria-hidden="true">
              👆
            </span>
          )}
        </div>
      )}
      <div className="tour-tip" style={tipStyle} key={index}>
        <p className="tour-text">{step.text}</p>
        <div className="tour-bar">
          <span className="tour-dots" aria-label={`${index + 1} / ${steps.length}`}>
            {steps.map((_, i) => (
              <i key={i} data-on={i === index} />
            ))}
          </span>
          {!last && (
            <button className="tour-skip" onClick={onDone}>
              {TUTORIAL.skip[language]}
            </button>
          )}
          <button className="tour-next" onClick={next} autoFocus>
            {last ? TUTORIAL.start[language] : TUTORIAL.next[language]}
          </button>
        </div>
      </div>
    </div>
  );
}
