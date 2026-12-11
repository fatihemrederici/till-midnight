import { useEffect, useRef, useState, type RefObject } from "react";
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

// A small panel under a button. A tap anywhere else, or Escape, closes it.
function usePanel(box: RefObject<HTMLDivElement | null>) {
  const [open, setOpen] = useState(false);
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
  }, [open, box]);
  return [open, setOpen] as const;
}

// Language, effects and volume buttons. In the same place on every screen.
// During a run there is also a way back to the main menu, asked once so a slip does not end the day.
export function Controls({
  language,
  onLanguage,
  onMenu,
  onMenuOpen,
}: {
  language: Language;
  onLanguage: (language: Language) => void;
  // Leaves the run for the main menu. Only on the play screen.
  onMenu?: () => void;
  // Tells the play screen the question is open, so the game waits.
  onMenuOpen?: (open: boolean) => void;
}) {
  const [volume, setVolumeState] = useState(getVolume());
  // Are effects reduced?
  const [low, setLow] = useState(isLowEffects());
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = usePanel(box);
  const menuBox = useRef<HTMLDivElement>(null);
  const [asking, setAsking] = usePanel(menuBox);

  useEffect(() => onMenuOpen?.(asking), [asking, onMenuOpen]);

  const changeVolume = (value: number) => {
    unlockAudio();
    setVolume(value);
    setVolumeState(value);
  };

  // Draw the buttons.
  return (
    <div className="controls">
      {onMenu && (
        <div className="menu" ref={menuBox}>
          <button
            className="sound"
            onClick={() => setAsking(!asking)}
            aria-expanded={asking}
            aria-label={UI.menu[language]}
            title={UI.menu[language]}
          >
            ☰
          </button>
          {asking && (
            <div className="volume-panel menu-panel" role="dialog" aria-label={UI.menu[language]}>
              <p>{UI.leaveRun[language]}</p>
              <div className="menu-actions">
                <button className="menu-leave" onClick={onMenu}>
                  {UI.menu[language]}
                </button>
                <button className="link" onClick={() => setAsking(false)}>
                  {UI.keepPlaying[language]}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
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
