// The vision: the disaster in quick cuts of photos, each one landing with a flash and a hit,
// its words underneath like film subtitles. On the last cut the glass breaks. Then you wake up:
// the morning comes into focus as your eyes open.
import { useEffect, useState } from "react";
import { setDrone, setHeartbeat } from "../audio/ambience";
import { glassBreak } from "../audio/glass";
import { vibrate } from "../audio/haptics";
import { sfx } from "../audio/sfx";
import { BrokenGlass } from "../components/Glass";
import { cardPhoto, visionPhoto } from "../data/images";
import type { Language, Story } from "../game/types";
import { say } from "../i18n/languages";
import { UI } from "../i18n/ui";

// How long a line stays: long enough to read, never long enough to feel safe.
function lineDuration(line: string): number {
  return Math.max(1700, 1000 + line.length * 42);
}

// The same crack every time this vision is seen.
const VISION_GLASS = 20261231;

export function VisionScreen({
  story,
  language,
  onDone,
}: {
  story: Story;
  language: Language;
  onDone: () => void;
}) {
  const [step, setStep] = useState(0);
  const awake = step >= story.vision.length;
  const last = step === story.vision.length - 1;
  const line = awake ? "" : say(story.vision[step], language);
  const duration = lineDuration(line);
  const [size] = useState(() => ({ width: window.innerWidth, height: window.innerHeight }));

  // Loud drone and a racing heart; every frame of the vision is loaded before it is needed.
  useEffect(() => {
    setDrone(0.28);
    setHeartbeat(620);
    story.vision.forEach((_, i) => (new Image().src = visionPhoto(story.id, i)));
    new Image().src = cardPhoto(story.id, story.cards[0]);
    return () => setHeartbeat(0);
  }, [story]);

  useEffect(() => {
    if (awake) {
      // The disaster is over: near silence.
      setDrone(0.05);
      setHeartbeat(0);
      return;
    }
    if (last) {
      sfx.crash();
      glassBreak();
      vibrate([60, 40, 220]);
    } else {
      sfx.flash();
      vibrate(40);
    }
    const timer = window.setTimeout(() => setStep((current) => current + 1), duration);
    return () => window.clearTimeout(timer);
  }, [step, awake, last, duration]);

  if (awake) {
    return (
      <div className="vision" data-awake="true">
        {/* The first moment of the day, blurred, coming into focus as the eyes open. */}
        <img className="vision-morning" src={cardPhoto(story.id, story.cards[0])} alt="" />
        <div className="vision-lid top" aria-hidden="true" />
        <div className="vision-lid bottom" aria-hidden="true" />
        <div className="vision-wake">
          <p className="lede wake">{say(story.wake, language)}</p>
          <button className="go" onClick={onDone}>
            {UI.continue[language]}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="vision" data-last={last}>
      {/* The photo of this line: it lands, then slowly pushes in. */}
      <img
        className="vision-frame"
        key={`frame-${step}`}
        src={visionPhoto(story.id, step)}
        alt=""
        style={{ animationDuration: `0.5s, ${duration}ms` }}
        onError={(event) => (event.currentTarget.style.visibility = "hidden")}
      />
      {last && <BrokenGlass seed={VISION_GLASS} width={size.width} height={size.height} />}
      {/* The flash, at the very moment of the sound. */}
      <div className="vision-flash" key={`flash-${step}`} data-last={last} />
      <p className="vision-line" key={step} data-last={last}>
        {line}
      </p>
      <button className="skip" onClick={() => setStep(story.vision.length)}>
        {UI.skip[language]}
      </button>
    </div>
  );
}
