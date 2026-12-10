import { useEffect } from "react";
import { setDrone, setHeartbeat } from "../audio/ambience";
import { vibrate } from "../audio/haptics";
import { sfx } from "../audio/sfx";
import { Controls } from "../components/Controls";
import { FeedbackLink } from "../components/FeedbackLink";
import type { Ending } from "../game/types";
import { say } from "../i18n/languages";
import { UI } from "../i18n/ui";
import type { ScreenProps } from "./types";

// The survival screen.
export function WinScreen({
  language,
  onLanguage,
  ending,
  tries,
  onAgain,
  onChapters,
}: Omit<ScreenProps, "story"> & {
  ending: Ending;
  tries: number;
  onAgain: () => void;
  onChapters: () => void;
}) {
  // When the screen opens: a chord and silence.
  useEffect(() => {
    sfx.win();
    vibrate(30);
    setHeartbeat(0);
    setDrone(0.03);
  }, []);

  return (
    <div className="app won-screen">
      <Controls language={language} onLanguage={onLanguage} />
      <div className="screen">
        <h1 className="big">{say(ending.title, language)}</h1>
        <p className="lede">{say(ending.text, language)}</p>
        <p className="small">
          {UI.attempt[language]} {tries}. {say(ending.hint, language)}
        </p>
        <button className="go" onClick={onAgain}>
          {UI.again[language]}
        </button>
        <button className="link" onClick={onChapters}>
          {UI.chapters[language]}
        </button>
        <FeedbackLink language={language} />
      </div>
    </div>
  );
}
