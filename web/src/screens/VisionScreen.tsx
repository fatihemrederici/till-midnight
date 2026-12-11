// The vision, cut like a short film. Each line is a shot with a role (see game/visionShots.ts):
// ordinary moments fade in, tension arrives with its sound first, the disaster hits hard, what is
// left is drained and muffled, and after a second of black silence the last line burns red.
// One sound at a time. Then you wake up: the morning comes into focus as your eyes open.
import { useEffect, useMemo, useRef, useState } from "react";
import { track } from "../analytics/track";
import { CHAPTER_INTROS } from "../i18n/chapters";
import { setDrone, setHeartbeat } from "../audio/ambience";
import { vibrate } from "../audio/haptics";
import { sfx, soundsReady, visionCutUrl } from "../audio/sfx";
import { cardPhoto, visionPhoto, visionVideo } from "../data/images";
import type { Language, Story } from "../game/types";
import {
  hasVideo,
  isFilmed,
  PRELAP_MS,
  SHOT_MS,
  SILENCE_MS,
  shotsOf,
  type ShotRole,
} from "../game/visionShots";
import { say } from "../i18n/languages";
import { CLUES } from "../i18n/clues";
import { UI } from "../i18n/ui";

// The words come in a moment after the picture: first you see and hear, then you read.
const LINE_DELAY_MS = 600;
// How long the intro on black stays, unless it is tapped away sooner.
const INTRO_MS = 6500;

// A piece of the film: a shot of one line, or the black silence before the last one.
type Beat = { shot: number; role: ShotRole; ms: number } | { shot: null; ms: number };

// The film's beats, each long enough for its words to be read after they appear.
function beatsOf(story: Story, language: Language): Beat[] {
  const roles = shotsOf(story.id, story.vision.length);
  const beats: Beat[] = [];
  roles.forEach((role, shot) => {
    if (role === "end") beats.push({ shot: null, ms: SILENCE_MS });
    const reading = LINE_DELAY_MS + 900 + say(story.vision[shot], language).length * 35;
    beats.push({ shot, role, ms: Math.max(SHOT_MS[role], reading) });
  });
  return beats;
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
  const beats = useMemo(() => beatsOf(story, language), [story, language]);
  // The beat on screen; past the last beat, you are awake.
  const [step, setStep] = useState(0);
  // The vision starts once its sounds have loaded, so the first shot is not the sound made in code.
  const [ready, setReady] = useState(false);
  const awake = step >= beats.length;
  // Who you are and how the vision comes: on black, before the first shot.
  const intro = CHAPTER_INTROS[story.id] ?? [];
  const [introDone, setIntroDone] = useState(intro.length === 0);
  // For the statistics: how long the vision ran, whether it was skipped, how long the wake was read.
  const started = useRef(Date.now());
  const skipped = useRef(false);
  const wokeAt = useRef(0);
  const beat = awake ? null : beats[step];
  const clues = CLUES[story.id] ?? [];
  // A filmed vision keeps its films' sound in step with the picture: nothing starts early.
  const filmed = isFilmed(story.id);
  const prelapOf = (role: ShotRole) => (filmed ? 0 : PRELAP_MS[role]);
  // A film that cannot play shows its shot's photo instead.
  const [failed, setFailed] = useState<number | null>(null);

  // A low drone under the film; every frame is loaded before it is needed.
  useEffect(() => {
    // A filmed vision is heard only through its films.
    setDrone(isFilmed(story.id) ? 0 : 0.1);
    setHeartbeat(0);
    story.vision.forEach((_, i) => {
      new Image().src = visionPhoto(story.id, i);
      // Moving shots are fetched ahead too, so they start the moment they are cut to.
      if (hasVideo(story.id, i)) void fetch(visionVideo(story.id, i)).catch(() => undefined);
    });
    new Image().src = cardPhoto(story.id, story.cards[0]);
    let open = true;
    // The sounds to wait for: in a filmed vision, only those of its films.
    const cuts = story.vision
      .map((_, i) =>
        isFilmed(story.id) && !hasVideo(story.id, i) ? null : visionCutUrl(story.id, i),
      )
      .filter((url) => url !== null);
    void soundsReady(["vision-hit", "vision-end"], cuts).then(() => open && setReady(true));
    return () => {
      open = false;
      setHeartbeat(0);
    };
  }, [story]);

  // The intro leaves by itself after a while.
  useEffect(() => {
    if (introDone) return;
    const timer = window.setTimeout(() => setIntroDone(true), INTRO_MS);
    return () => window.clearTimeout(timer);
  }, [introDone]);
  useEffect(() => {
    if (awake && wokeAt.current === 0) wokeAt.current = Date.now();
  }, [awake]);
  const skip = () => {
    skipped.current = true;
    setIntroDone(true);
    setStep(beats.length);
  };
  const wakeUp = () => {
    track("vision", {
      chapter: story.id,
      x: skipped.current ? "skipped" : "watched",
      ms: wokeAt.current - started.current,
      n: Date.now() - wokeAt.current,
    });
    onDone();
  };

  useEffect(() => {
    if (!ready || !introDone) return;
    if (!beat) {
      // The disaster is over: near silence.
      setDrone(0.05);
      return;
    }
    const timers: number[] = [];
    const later = (ms: number, run: () => void) => timers.push(window.setTimeout(run, ms));
    if (beat.shot === null) {
      // Black silence: even the drone stops.
      setDrone(0);
    } else {
      // A shot's sound starts here unless it already started under the shot before.
      const previous = beats[step - 1];
      const prelapped = previous && previous.shot !== null && prelapOf(beat.role) > 0;
      if (!prelapped) sfx.visionShot(story.id, beat.shot, beat.role);
      if (beat.role === "chaos") vibrate([60, 40, 200]);
      if (beat.role === "end") vibrate([80, 50, 260]);
      if (beat.role === "after" && !filmed) setDrone(0.04);
    }
    // The next shot's sound, early, so it pulls the ear forward.
    const next = beats[step + 1];
    if (next && next.shot !== null && prelapOf(next.role) > 0 && beat.shot !== null) {
      const { shot, role } = next;
      later(beat.ms - prelapOf(role), () => sfx.visionShot(story.id, shot, role));
    }
    later(beat.ms, () => setStep((current) => current + 1));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
    // Each beat plays once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, introDone, step]);

  if (awake) {
    return (
      <div className="vision" data-awake="true">
        {/* The first moment of the day, blurred, coming into focus as the eyes open. */}
        <img className="vision-morning" src={cardPhoto(story.id, story.cards[0])} alt="" />
        <div className="vision-lid top" aria-hidden="true" />
        <div className="vision-lid bottom" aria-hidden="true" />
        <div className="vision-wake">
          <p className="lede wake">{say(story.wake, language)}</p>
          <p className="wake-goal">{UI.wakeGoal[language]}</p>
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
          <button className="go" onClick={wakeUp}>
            {UI.continue[language]}
          </button>
        </div>
      </div>
    );
  }

  // Before the vision: who you are and how it comes, one line at a time. A tap moves on.
  if (!introDone) {
    return (
      <div className="vision cinema vision-intro" onClick={() => setIntroDone(true)}>
        <div className="vision-bars" aria-hidden="true" />
        <div className="intro-lines">
          {intro.map((line, i) => (
            <p key={i} className={i === intro.length - 1 ? "intro-line last" : "intro-line"}>
              {say(line, language)}
            </p>
          ))}
        </div>
        <button
          className="skip"
          onClick={(event) => {
            event.stopPropagation();
            skip();
          }}
        >
          {UI.skip[language]}
        </button>
      </div>
    );
  }

  // Darkness for the moment it takes the sounds to load, and for the silence before the end.
  if (!ready || !beat || beat.shot === null) {
    return (
      <div className="vision cinema">
        <div className="vision-bars" aria-hidden="true" />
        {ready && (
          <button className="skip" onClick={skip}>
            {UI.skip[language]}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="vision cinema" data-role={beat.role} data-last={beat.role === "end"}>
      {/* The shot, a short film or a photo, arriving the way its role asks, then slowly pushing in. */}
      {hasVideo(story.id, beat.shot) && failed !== step ? (
        <video
          className="vision-frame"
          key={`frame-${step}`}
          src={visionVideo(story.id, beat.shot)}
          autoPlay
          muted
          playsInline
          preload="auto"
          onError={() => setFailed(step)}
          style={{ animationDuration: `var(--enter), ${beat.ms + 600}ms` }}
        />
      ) : (
        <img
          className="vision-frame"
          key={`frame-${step}`}
          src={visionPhoto(story.id, beat.shot)}
          alt=""
          style={{ animationDuration: `var(--enter), ${beat.ms + 600}ms` }}
          onError={(event) => (event.currentTarget.style.visibility = "hidden")}
        />
      )}
      {beat.role === "chaos" && <div className="vision-flash" key={`flash-${step}`} />}
      <div className="vision-bars" aria-hidden="true" />
      <p className="vision-line" key={step} style={{ animationDelay: `${LINE_DELAY_MS}ms` }}>
        {say(story.vision[beat.shot], language)}
      </p>
      <button className="skip" onClick={skip}>
        {UI.skip[language]}
      </button>
    </div>
  );
}
