// "How to play" on the title screen: the same four ideas as the first-game tutorial,
// each with a small picture, without starting a game.
import { useEffect, useState } from "react";
import { MeterIcon } from "./MeterIcon";
import type { Language } from "../game/types";
import { DEFAULT_METERS, EXAMPLE_CHAIN, metersText, TUTORIAL } from "../i18n/tutorial";
import { Clock } from "./Clock";

// Filled pips of the example meters.
const EXAMPLE_VALUES = [3, 1];

export function HowToPlay({ language, onClose }: { language: Language; onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const [mind, body] = DEFAULT_METERS[language];
  const chain = EXAMPLE_CHAIN[language];

  const steps = [
    {
      text: TUTORIAL.clock[language],
      picture: (
        <div className="howto-clock">
          <Clock value="08:14" lie={false} />
          <span className="howto-goal">→ 00:00</span>
        </div>
      ),
    },
    {
      text: TUTORIAL.swipe[language],
      picture: (
        <div className="howto-swipe" aria-hidden="true">
          <span className="howto-arrow">←</span>
          <div className="howto-card">
            <i />
            <i />
            <i />
            <span className="tour-hand">👆</span>
          </div>
          <span className="howto-arrow">→</span>
        </div>
      ),
    },
    {
      text: metersText(language, mind, body),
      picture: (
        <div className="howto-meters" aria-hidden="true">
          {[mind, body].map((meter, i) => (
            <div className="howto-meter" key={meter.label} data-low={EXAMPLE_VALUES[i] <= 1}>
              <span>
                <MeterIcon id={meter.id} /> {meter.label}
              </span>
              <span className="howto-pips">
                {Array.from({ length: 5 }, (_, pip) => (
                  <i key={pip} data-on={pip < EXAMPLE_VALUES[i]} />
                ))}
              </span>
            </div>
          ))}
        </div>
      ),
    },
    {
      text: TUTORIAL.traps[language],
      picture: (
        <ol className="howto-chain">
          {chain.steps.map(([time, past]) => (
            <li key={time}>
              <b>{time}</b> {past}
            </li>
          ))}
          <li className="howto-death">{chain.death}</li>
        </ol>
      ),
    },
  ];
  const last = index === steps.length - 1;

  // Keyboard: arrows move between steps, Escape closes.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight") setIndex((i) => Math.min(i + 1, steps.length - 1));
      if (event.key === "ArrowLeft") setIndex((i) => Math.max(i - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, steps.length]);

  return (
    <div
      className="howto"
      role="dialog"
      aria-modal="true"
      aria-label={TUTORIAL.howToPlay[language]}
    >
      <div className="howto-panel">
        <button className="howto-close" onClick={onClose} aria-label={TUTORIAL.close[language]}>
          ×
        </button>
        <h2 className="howto-title">{TUTORIAL.howToPlay[language]}</h2>
        <div className="howto-step" key={index}>
          <div className="howto-picture">{steps[index].picture}</div>
          <p className="howto-text">{steps[index].text}</p>
        </div>
        <div className="tour-bar">
          <span className="tour-dots" aria-label={`${index + 1} / ${steps.length}`}>
            {steps.map((_, i) => (
              <i key={i} data-on={i === index} />
            ))}
          </span>
          {index > 0 && (
            <button className="tour-skip" onClick={() => setIndex(index - 1)}>
              {TUTORIAL.back[language]}
            </button>
          )}
          <button
            className="tour-next"
            onClick={() => (last ? onClose() : setIndex(index + 1))}
            autoFocus
          >
            {last ? TUTORIAL.gotIt[language] : TUTORIAL.next[language]}
          </button>
        </div>
      </div>
    </div>
  );
}
