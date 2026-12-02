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
// "How to play" shows the tutorial again.
import { resetTutorial } from "../hooks/useTutorial";
import { TUTORIAL } from "../i18n/tutorial";

// Title screen: a live countdown to the player's own midnight over a foggy street at night,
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

  return (
    <div className="app title-app">
      {/* An empty street at night, a clock tower in the fog. */}
      <div className="backdrop" aria-hidden="true">
        <img src="/title/street.jpg" alt="" />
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
          {chapters.length > 0 && (
            <button
              className="link how-to"
              onClick={() => {
                // Show the tutorial again, in the first chapter.
                resetTutorial();
                unlockAudio();
                onPick(chapters[0].id);
              }}
            >
              {TUTORIAL.howToPlay[language]}
            </button>
          )}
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
    </div>
  );
}
