import { useEffect, useRef, useState } from "react";
import { getVolume, setVolume, unlockAudio } from "../audio/synth";
import { sfx } from "../audio/sfx";
import { isLowEffects, setLowEffects } from "../data/effects";
import type { Language } from "../game/types";
import { LANGUAGES } from "../i18n/languages";
import { UI } from "../i18n/ui";

// The speaker shows how loud the game is.
function speaker(volume: number): string {
  if (volume === 0) return "🔇";
  if (volume < 34) return "🔈";
  if (volume < 67) return "🔉";
  return "🔊";
}

// Language, effects and volume buttons. In the same place on every screen.
export function Controls({
  language,
  onLanguage,
}: {
  language: Language;
  onLanguage: (language: Language) => void;
}) {
  const [volume, setVolumeState] = useState(getVolume());
  // Is the volume slider open?
  const [open, setOpen] = useState(false);
  // Are effects reduced?
  const [low, setLow] = useState(isLowEffects());
  const box = useRef<HTMLDivElement>(null);

  // A tap anywhere else, or Escape, closes the slider.
  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (
        event instanceof KeyboardEvent
          ? event.key === "Escape"
          : !box.current?.contains(event.target as Node)
      )
        setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const changeVolume = (value: number) => {
    unlockAudio();
    setVolume(value);
    setVolumeState(value);
  };

  // Draw the buttons.
  return (
    <div className="controls">
      {/* Language picker: tapping it changes every text at once. */}
      <div className="languages" role="group" aria-label={UI.language[language]}>
        {LANGUAGES.map((item) => (
          <button
            key={item.id}
            className="language"
            aria-pressed={item.id === language}
            onClick={() => onLanguage(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {/* Effects button: for people bothered by the eyelids and shaking. */}
      <button
        className="sound"
        onClick={() => {
          setLowEffects(!low);
          setLow(!low);
        }}
        aria-pressed={!low}
        aria-label={low ? UI.effectsLow[language] : UI.effectsFull[language]}
        title={low ? UI.effectsLow[language] : UI.effectsFull[language]}
      >
        {low ? "◌" : "✦"}
      </button>
      {/* Volume: the speaker opens a slider. Down to zero is silence. */}
      <div className="volume" ref={box}>
        <button
          className="sound"
          onClick={() => {
            unlockAudio();
            setOpen(!open);
          }}
          aria-expanded={open}
          aria-label={`${UI.volume[language]}: ${volume}%`}
          title={`${UI.volume[language]}: ${volume}%`}
        >
          {speaker(volume)}
        </button>
        {open && (
          <div className="volume-panel">
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={volume}
              aria-label={UI.volume[language]}
              onChange={(event) => changeVolume(Number(event.target.value))}
              // A short sound at the new level, so the player hears how loud it is.
              onPointerUp={() => sfx.tick()}
              onKeyUp={() => sfx.tick()}
            />
            <span className="volume-value">{volume}</span>
          </div>
        )}
      </div>
    </div>
  );
}
