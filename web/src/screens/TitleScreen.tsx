// Ses motoru.
import { unlockAudio } from "../audio/synth";
// Airport-board digits, the same clock as in the game.
import { Clock } from "../components/Clock";
// Dil ve ses düğmeleri.
import { Controls } from "../components/Controls";
// Tipler.
import type { Language, StorySummary } from "../game/types";
// Saklı ilerleme.
import { readFound } from "../hooks/useFoundEndings";
// The real countdown to tonight's midnight.
import { useTimeToMidnight } from "../hooks/useTimeToMidnight";
// Photo and hook line of each chapter.
import { CHAPTER_COVERS, coverUrl } from "../i18n/chapters";
// Dil yardımcısı.
import { say } from "../i18n/languages";
// Yazılar.
import { GAME_TITLE, UI } from "../i18n/ui";
// "How to play" explains the game right here, without starting it.
import { useEffect, useRef, useState } from "react";
import { HowToPlay } from "../components/HowToPlay";
// Snow falling past the clock tower.
import { Snow } from "../components/Snow";
import { TUTORIAL } from "../i18n/tutorial";

// Title screen: a live countdown to the player's own midnight over a snowy old street at night,
// and every chapter as a case file stamped with the deaths found so far.
export function TitleScreen({
  chapters,
  language,
  onLanguage,
  onPick,
}: {
  chapters: StorySummary[];
  language: Language;
  onLanguage: (language: Language) => void;
  onPick: (id: string) => void;
}) {
  const left = useTimeToMidnight();
  const [helping, setHelping] = useState(false);
  const backdrop = useRef<HTMLDivElement>(null);

  // The street moves a little against the pointer or the tilt of the phone, so it feels deep.
  useEffect(() => {
    const element = backdrop.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lean = (x: number, y: number) => {
      element.style.setProperty("--px", x.toFixed(3));
      element.style.setProperty("--py", y.toFixed(3));
    };
    const onPointer = (event: PointerEvent) =>
      lean(event.clientX / window.innerWidth - 0.5, event.clientY / window.innerHeight - 0.5);
    const onTilt = (event: DeviceOrientationEvent) => {
      if (event.gamma == null || event.beta == null) return;
      const clamp = (value: number) => Math.max(-0.5, Math.min(0.5, value));
      lean(clamp(event.gamma / 60), clamp((event.beta - 45) / 60));
    };
    window.addEventListener("pointermove", onPointer);
    window.addEventListener("deviceorientation", onTilt);
    return () => {
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("deviceorientation", onTilt);
    };
  }, []);

  return (
    <div className="app title-app">
      {/* An empty street at night, a clock tower in the fog. */}
      <div className="backdrop" ref={backdrop} aria-hidden="true">
        <img src="/title/tower.jpg" alt="" />
        <div className="fog" />
        <Snow />
      </div>
      <Controls language={language} onLanguage={onLanguage} />
      <div className="screen title-screen">
        <header className="title-head">
          <h1 className="big">{GAME_TITLE}</h1>
          <div className="countdown">
            <Clock value={left} lie={false} />
            <p className="countdown-label">{UI.untilMidnight[language]}</p>
          </div>
          <p className="lede">{UI.tagline[language]}</p>
          <button className="link how-to" onClick={() => setHelping(true)}>
            {TUTORIAL.howToPlay[language]}
          </button>
        </header>
        <ol className="files">
          {chapters.map((chapter, i) => {
            // Bu bölümde bulunan ölüm sayısı.
            const found = readFound(chapter.id).filter((id) => chapter.deaths.includes(id)).length;
            const cover = CHAPTER_COVERS[chapter.id];
            return (
              <li key={chapter.id}>
                <button
                  className="file"
                  onClick={() => {
                    // Tarayıcı sesi ilk dokunuştan sonra açar.
                    unlockAudio();
                    onPick(chapter.id);
                  }}
                >
                  {cover && (
                    <img className="file-photo" src={coverUrl(chapter.id, cover.image)} alt="" />
                  )}
                  <span className="file-body">
                    <span className="file-case">
                      {UI.caseFile[language]} {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="file-title">{say(chapter.title, language)}</span>
                    {cover && <span className="file-blurb">{say(cover.blurb, language)}</span>}
                  </span>
                  <span className="file-stamp" data-found={found > 0}>
                    <span className="file-stamp-count">
                      {found}/{chapter.deaths.length}
                    </span>
                    <span className="file-stamp-label">{UI.deaths[language]}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
      {helping && <HowToPlay language={language} onClose={() => setHelping(false)} />}
    </div>
  );
}
