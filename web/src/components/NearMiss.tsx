// A narrow escape. The safe side was chosen, but a trap set earlier had made the other side deadly.
// Time stops on that card for a moment: the death that would have happened is shown, then stamped
// "Not today", so the player feels how close it was. Tap to go on once it has landed.
import { useEffect, useState } from "react";
import { heartbeatNow, setHeartbeat } from "../audio/ambience";
import { vibrate } from "../audio/haptics";
import { sfx } from "../audio/sfx";
import { imagesOf } from "../data/images";
import type { Escape } from "../game/engine";
import type { Language, Story } from "../game/types";
import { say } from "../i18n/languages";
import { UI } from "../i18n/ui";

// How long the moment lasts, when the stamp lands, and from when a tap may end it early.
export const NEAR_MISS_MS = 3800;
const STAMP_MS = 1700;
const SKIP_AFTER_MS = 1300;

export function NearMiss({
  story,
  escape,
  language,
  onDone,
}: {
  story: Story;
  escape: Escape;
  language: Language;
  onDone: () => void;
}) {
  const ending = story.endings.find((item) => item.id === escape.ending);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const before = heartbeatNow();
    sfx.nearMiss();
    vibrate([40, 30, 160]);
    setHeartbeat(0);
    const timers = [
      window.setTimeout(() => {
        sfx.stamp();
        vibrate(35);
      }, STAMP_MS),
      window.setTimeout(() => setReady(true), SKIP_AFTER_MS),
      window.setTimeout(() => sfx.exhale(), NEAR_MISS_MS - 900),
      window.setTimeout(onDone, NEAR_MISS_MS),
    ];
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      setHeartbeat(before);
    };
    // Only when it opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!ending) return null;
  const photo = escape.card.image ? `${imagesOf(story.id)}/${escape.card.image}` : null;

  return (
    <div
      className="near"
      role="alert"
      onClick={() => ready && onDone()}
      style={{ animationDuration: `${NEAR_MISS_MS}ms` }}
    >
      {photo && <div className="near-photo" style={{ backgroundImage: `url(${photo})` }} />}
      <div className="near-flash" aria-hidden="true" />
      <div className="near-body">
        <p className="near-label">{UI.closeCall[language]}</p>
        <p className="near-time">{escape.time}</p>
        <h2 className="near-title">{say(ending.title, language)}</h2>
        <p className="near-text">{say(ending.text, language)}</p>
        <p className="near-stamp" aria-hidden="true">
          {UI.notToday[language]}
        </p>
        <p className="near-past">{say(escape.card[escape.side].past, language)}.</p>
      </div>
    </div>
  );
}
