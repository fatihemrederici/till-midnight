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
import { UI } from "../i18n/ui";

// Title screen: a live countdown to the player's own midnight, over the chapters' vision photos,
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
  // Chapters that have a cover photo, for the slow slideshow behind everything.
  const reel = chapters.filter((chapter) => CHAPTER_COVERS[chapter.id]);

  return (
    <div className="app title-app">
      <div className="reel" aria-hidden="true">
        {reel.map((chapter, i) => (
          <img
            key={chapter.id}
            src={coverUrl(chapter.id, CHAPTER_COVERS[chapter.id].image)}
            alt=""
            style={{ animationDelay: `${i * 8}s`, animationDuration: `${reel.length * 8}s` }}
          />
        ))}
      </div>
      <Controls language={language} onLanguage={onLanguage} />
      <div className="screen title-screen">
        <header className="title-head">
          <h1 className="big">{UI.gameTitle[language]}</h1>
          <div className="countdown">
            <Clock value={left} lie={false} />
            <p className="countdown-label">{UI.untilMidnight[language]}</p>
          </div>
          <p className="lede">{UI.tagline[language]}</p>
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
                  {cover && <img className="file-photo" src={coverUrl(chapter.id, cover.image)} alt="" />}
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
