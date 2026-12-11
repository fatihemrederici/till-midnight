// The survival screen: the report of the death that did not happen. Midnight has passed, the
// first light comes up over the last moment of the day, and the deaths you slipped past are
// listed one by one, each crossed out.
import { useEffect, useState } from "react";
import { track } from "../analytics/track";
import { setDrone, setHeartbeat } from "../audio/ambience";
import { vibrate } from "../audio/haptics";
import { sfx } from "../audio/sfx";
import { Controls } from "../components/Controls";
import { FeedbackLink } from "../components/FeedbackLink";
import { cardPhoto } from "../data/images";
import { shareDeath } from "../data/share";
import { currentCard, escapesOf, replay } from "../game/engine";
import type { Ending, GameState } from "../game/types";
import { say } from "../i18n/languages";
import { DEATH, SURVIVAL, UI } from "../i18n/ui";
import type { ScreenProps } from "./types";

// The escapes appear one by one, after the title has landed.
const LIST_DELAY_MS = 1400;
const LIST_STEP_MS = 600;

export function WinScreen({
  story,
  language,
  onLanguage,
  ending,
  state,
  found,
  tries,
  onAgain,
  onDeaths,
  onChapters,
}: ScreenProps & {
  ending: Ending;
  state: GameState;
  found: number;
  tries: number;
  onAgain: () => void;
  onDeaths: () => void;
  onChapters: () => void;
}) {
  const escapes = escapesOf(story, state.choices);
  const [shown, setShown] = useState(0);
  const [note, setNote] = useState<string | null>(null);

  // When the screen opens: a chord, the heart slows down, then the escapes land one by one.
  useEffect(() => {
    sfx.win();
    vibrate(30);
    setHeartbeat(0);
    setDrone(0.03);
    const timers = escapes.map((_, i) =>
      window.setTimeout(
        () => {
          setShown(i + 1);
          sfx.stamp();
        },
        LIST_DELAY_MS + i * LIST_STEP_MS,
      ),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
    // Only when the screen opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The last moment of the day: the card of the final choice.
  const last = currentCard(story, replay(story, state.choices.slice(0, -1)));
  const photo = cardPhoto(story.id, last);
  const total = story.deaths.length;
  const titleOf = (id: string) => story.endings.find((item) => item.id === id)?.title;

  const onShare = async () => {
    track("share", { chapter: story.id, ending: ending.id, x: "win" });
    const result = await shareDeath({
      photo,
      time: "00:00:00",
      title: say(ending.title, language),
      text: SURVIVAL.escapedCount[language].replace("{count}", String(escapes.length)),
      language,
      survived: true,
    });
    if (result === "saved") setNote(DEATH.shared[language]);
  };

  return (
    <div className="app death won">
      <div className="death-photo" aria-hidden="true">
        <img src={photo} alt="" />
      </div>
      <Controls language={language} onLanguage={onLanguage} />

      <main className="death-report">
        <p className="death-head">
          {SURVIVAL.closed[language]} · {UI.attempt[language]} {tries}
        </p>
        <p className="death-clock won-clock">
          00:00
          <small>:00</small>
        </p>
        <p className="death-clock-label">{SURVIVAL.sawMidnight[language]}</p>
        <h1 className="death-title">{say(ending.title, language)}</h1>
        <p className="death-text">{say(ending.text, language)}</p>

        <h2 className="death-chain-label">{SURVIVAL.escapedTitle[language]}</h2>
        {escapes.length > 0 ? (
          <ol className="won-escapes">
            {escapes.map((escape, i) => {
              const title = titleOf(escape.ending);
              return (
                <li key={i} data-on={i < shown}>
                  <span className="death-step-time">{escape.time}</span>
                  <div>
                    <p className="won-escape-title">{title ? say(title, language) : ""}</p>
                    <p className="won-escape-past">
                      {say(escape.card[escape.side].past, language)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="won-none">{SURVIVAL.noEscapes[language]}</p>
        )}

        <div className="death-actions">
          <button className="death-rewind won-again" onClick={onAgain}>
            {SURVIVAL.again[language]}
          </button>
          <button className="death-share" onClick={onShare}>
            {SURVIVAL.share[language]}
          </button>
          {note && <p className="death-note">{note}</p>}
          <p className="death-links">
            <button className="link" onClick={onDeaths}>
              {UI.deaths[language]} {found}/{total}
            </button>
            <button className="link" onClick={onChapters}>
              {UI.chapters[language]}
            </button>
          </p>
          <FeedbackLink language={language} />
        </div>
      </main>
    </div>
  );
}
