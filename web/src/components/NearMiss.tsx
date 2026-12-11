// A narrow escape, seen as a short vision. The safe side was chosen, but a trap set earlier had
// made the other side deadly. First the player feels it coming: the screen drains, blurs and
// reddens while the heart races. Then, in the cuts of the opening vision, the day shows what
// almost happened: the moment the trap was set, the other choice, and the death it led to.
// The eyes open again on the card, and the death is stamped "Not today".
import { useEffect, useState } from "react";
import { heartbeatNow, setHeartbeat } from "../audio/ambience";
import { vibrate } from "../audio/haptics";
import { sfx } from "../audio/sfx";
import { cardPhoto } from "../data/images";
import type { Escape } from "../game/engine";
import type { Language, Story, Text } from "../game/types";
import { say } from "../i18n/languages";
import { UI } from "../i18n/ui";

// The feeling before the vision, and the waking up after it.
const ENTER_MS = 1300;
const WAKE_MS = 3000;
// How long a cut stays: long enough to read.
const cutLength = (line: string) => Math.max(1900, 900 + line.length * 40);

type Cut = { photo: string; line: string; big?: string; last?: boolean };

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
  const other = escape.side === "left" ? "right" : "left";
  const lower = (text: Text) => say(text, language).replace(/\.$/, "");

  // The cuts: why it was coming, what you nearly chose, and how it would have ended.
  const cuts: Cut[] = [];
  if (escape.cause) {
    cuts.push({
      photo: cardPhoto(story.id, escape.cause.card),
      line: `${escape.cause.card.time}. ${lower(escape.cause.card[escape.cause.side].past)}.`,
    });
  }
  cuts.push({
    photo: cardPhoto(story.id, escape.card),
    line: UI.ifYouHad[language].replace("{choice}", say(escape.card[other].label, language)),
  });
  cuts.push({
    photo: cardPhoto(story.id, escape.card),
    line: UI.youWouldDie[language],
    big: ending ? `${escape.time} · ${say(ending.title, language)}` : undefined,
    last: true,
  });

  // -1: the feeling before; 0..n-1: the cuts; n: waking up.
  const [step, setStep] = useState(-1);
  const awake = step >= cuts.length;
  const cut = step >= 0 && !awake ? cuts[step] : null;

  // Time slows down: the heart goes quiet, and a clock ticks slower and deeper until the vision
  // ends. At the end everything goes back to how it was.
  useEffect(() => {
    const before = heartbeatNow();
    setHeartbeat(0);
    sfx.foresee();
    vibrate([30, 60, 30]);
    cuts.forEach((item) => (new Image().src = item.photo));
    let beat = 0;
    let timer = 0;
    const tick = () => {
      sfx.slowTick(beat);
      beat += 1;
      timer = window.setTimeout(tick, Math.min(1800, 700 + beat * 160));
    };
    timer = window.setTimeout(tick, 500);
    return () => {
      window.clearTimeout(timer);
      setHeartbeat(before);
    };
    // Only when it opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const timers: number[] = [];
    const later = (ms: number, run: () => void) => timers.push(window.setTimeout(run, ms));
    if (step < 0) later(ENTER_MS, () => setStep(0));
    else if (cut) {
      if (cut.last) {
        sfx.nearMiss();
        vibrate([60, 40, 200]);
      } else {
        sfx.flash();
        vibrate(40);
      }
      later(cutLength(cut.line + (cut.big ?? "")) + (cut.last ? 600 : 0), () => setStep(step + 1));
    } else {
      // Waking up: a gasp, the stamp, a long breath out, and back to the day.
      sfx.gasp();
      later(1100, () => {
        sfx.stamp();
        vibrate(35);
      });
      later(WAKE_MS - 900, () => sfx.exhale());
      later(WAKE_MS, onDone);
    }
    return () => timers.forEach((timer) => window.clearTimeout(timer));
    // Each step plays once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  if (step < 0) return <div className="foresee" aria-hidden="true" />;

  if (awake) {
    return (
      <div className="vision near-wake" data-awake="true" onClick={onDone}>
        <img className="vision-morning" src={cardPhoto(story.id, escape.card)} alt="" />
        <div className="vision-lid top" aria-hidden="true" />
        <div className="vision-lid bottom" aria-hidden="true" />
        <div className="near-wake-words" role="status">
          <p className="near-label">{UI.closeCall[language]}</p>
          {ending && <p className="near-dead">{say(ending.title, language)}</p>}
          <p className="near-stamp">{UI.notToday[language]}</p>
          <p className="near-past">{say(escape.card[escape.side].past, language)}.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="vision near-vision" data-last={cut!.last ?? false} role="alert">
      <img className="vision-frame" key={`frame-${step}`} src={cut!.photo} alt="" />
      <div className="vision-flash" key={`flash-${step}`} data-last={cut!.last ?? false} />
      {cut!.big && (
        <p className="near-big" key={`big-${step}`}>
          {cut!.big}
        </p>
      )}
      <p className="vision-line" key={step} data-last={cut!.last ?? false}>
        {cut!.line}
      </p>
      <button className="skip" onClick={() => onDone()}>
        {UI.skip[language]}
      </button>
    </div>
  );
}
