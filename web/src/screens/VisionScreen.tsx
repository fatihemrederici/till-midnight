// The vision: the disaster in quick cuts of photos, each one landing with a flash and a hit,
// its words underneath like film subtitles. The last cut burns red. Then you wake up:
// the morning comes into focus as your eyes open.
import { useEffect, useState } from "react";
import { setDrone, setHeartbeat } from "../audio/ambience";
import { vibrate } from "../audio/haptics";
import { sfx, soundsReady, visionCutUrl } from "../audio/sfx";
import { cardPhoto, visionPhoto } from "../data/images";
import type { Language, Story } from "../game/types";
import { say } from "../i18n/languages";
import { CLUES } from "../i18n/clues";
import { UI } from "../i18n/ui";

// How long a line stays: long enough to read, never long enough to feel safe.
function lineDuration(line: string): number {
  return Math.max(1700, 1000 + line.length * 42);
}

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
  // The vision starts once its sounds have loaded, so the first cut is not the sound made in code.
  const [ready, setReady] = useState(false);
  const awake = step >= story.vision.length;
  const last = step === story.vision.length - 1;
  const line = awake ? "" : say(story.vision[step], language);
  const clues = CLUES[story.id] ?? [];
  const duration = lineDuration(line);

  // A loud drone; every frame of the vision is loaded before it is needed.
  useEffect(() => {
    setDrone(0.28);
    setHeartbeat(0);
    story.vision.forEach((_, i) => (new Image().src = visionPhoto(story.id, i)));
    new Image().src = cardPhoto(story.id, story.cards[0]);
    let open = true;
    const cuts = story.vision
      .map((_, i) => visionCutUrl(story.id, i))
      .filter((url) => url !== null);
    void soundsReady(["vision-hit", "vision-end"], cuts).then(() => open && setReady(true));
    return () => {
      open = false;
      setHeartbeat(0);
    };
  }, [story]);

  useEffect(() => {
    if (!ready) return;
    if (awake) {
      // The disaster is over: near silence.
      setDrone(0.05);
      setHeartbeat(0);
      return;
    }
    sfx.visionCut(story.id, step, last);
    vibrate(last ? [60, 40, 220] : 40);
    const timer = window.setTimeout(() => setStep((current) => current + 1), duration);
    return () => window.clearTimeout(timer);
  }, [ready, step, awake, last, duration, story.id]);

  if (awake) {
    return (
      <div className="vision" data-awake="true">
        {/* The first moment of the day, blurred, coming into focus as the eyes open. */}
        <img className="vision-morning" src={cardPhoto(story.id, story.cards[0])} alt="" />
        <div className="vision-lid top" aria-hidden="true" />
        <div className="vision-lid bottom" aria-hidden="true" />
        <div className="vision-wake">
          <p className="lede wake">{say(story.wake, language)}</p>
          {clues.length > 0 && (
            <div className="vision-clues">
              <p className="vision-clues-title">{UI.clues[language]}</p>
              <ul>
                {clues.map((clue, i) => (
                  <li key={i} style={{ animationDelay: `${2.8 + i * 0.7}s` }}>
                    {say(clue, language)}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <button className="go" onClick={onDone}>
            {UI.continue[language]}
          </button>
        </div>
      </div>
    );
  }

  // Darkness for the moment it takes the sounds to load.
  if (!ready) return <div className="vision" />;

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
