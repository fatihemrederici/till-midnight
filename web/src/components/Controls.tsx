import { useState } from "react";
import { isMuted, setMuted, unlockAudio } from "../audio/synth";
import { isLowEffects, setLowEffects } from "../data/effects";
import type { Language } from "../game/types";
import { LANGUAGES } from "../i18n/languages";
import { UI } from "../i18n/ui";

// Language and sound buttons. In the same place on every screen.
export function Controls({
  language,
  onLanguage,
}: {
  language: Language;
  onLanguage: (language: Language) => void;
}) {
  // Mute state for the button's look.
  const [muted, setMutedState] = useState(isMuted());
  // Are effects reduced?
  const [low, setLow] = useState(isLowEffects());

  // Turns sound on and off.
  const toggle = () => {
    // Start the audio engine.
    unlockAudio();
    // The new value.
    setMuted(!muted);
    setMutedState(!muted);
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
      {/* Sound button. */}
      <button
        className="sound"
        onClick={toggle}
        aria-label={muted ? UI.soundOff[language] : UI.soundOn[language]}
      >
        {muted ? "🔇" : "🔊"}
      </button>
    </div>
  );
}
