import { Controls } from "../components/Controls";
import { Meters } from "../components/Meters";
import { track } from "../analytics/track";
import { SwipeCard } from "../components/SwipeCard";
// The photo of the place behind the cards.
import { PlaceBackdrop } from "../components/PlaceBackdrop";
import { choose, currentCard, escapeOf, type Escape } from "../game/engine";
import { timerOf } from "../game/timers";
import { NearMiss } from "../components/NearMiss";
import { Countdown } from "../components/Countdown";
import { Blink, Eyelids, HeartPulse } from "../components/MeterEffects";
import { dayPhase, dayProgress, toMinutes } from "../game/clock";
import { Clock } from "../components/Clock";
import { omenText } from "../game/omens";
import type { GameState, Side } from "../game/types";
import { useGameFeedback } from "../hooks/useGameFeedback";
import { useMeterEffects } from "../hooks/useMeterEffects";
import { useSwipe } from "../hooks/useSwipe";
import { say } from "../i18n/languages";
import { UI } from "../i18n/ui";
import type { ScreenProps } from "./types";
import { useEffect, useState } from "react";
// First-game tutorial and the low meter hint.
import { Tutorial, type TutorialStep } from "../components/Tutorial";
import {
  lowMeterHintSeen,
  markLowMeterHintSeen,
  markTutorialSeen,
  tutorialSeen,
} from "../hooks/useTutorial";
import { lowMeterText, metersText, TUTORIAL, type MeterName } from "../i18n/tutorial";
import { imagesOf, placePhoto } from "../data/images";
// Phone notifications and the cracked screen of death.
import { Pings } from "../components/Pings";
import { type DeathMoment, DeathMomentOverlay, prepareDeath } from "../components/DeathMoment";
import { setScore, stopScore } from "../audio/score";

// The minute the last hour starts: 23:00.
const LAST_HOUR = 23 * 60;
// How long the low meter hint stays on screen.
const HINT_MS = 6000;

// Devices with a mouse also get the arrow keys explained.
const hasKeyboard = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;

// The play screen: clock, meters and the swiped card.
export function PlayScreen({
  story,
  language,
  onLanguage,
  state,
  tries,
  onChoose,
  dying = false,
  moment = null,
  onMenu,
}: ScreenProps & {
  state: GameState;
  tries: number;
  onChoose: (side: Side) => void;
  // The last choice killed the player: the screen cracks before the death screen opens.
  dying?: boolean;
  // The second the clock stopped at.
  moment?: DeathMoment | null;
  // Leaves the run for the main menu.
  onMenu: () => void;
}) {
  // The current card.
  const card = currentCard(story, state);
  // The card's real time and the time shown. Like the kitchen clock, it can lie.
  const time = card.time;
  const shown = card.shownTime ?? time;
  // The tutorial shows in the player's first game, until they finish or skip it.
  const [touring, setTouring] = useState(() => !tutorialSeen());
  // The "back to the main menu?" question is open: the game waits.
  const [asking, setAsking] = useState(false);
  // The low meter hint, shown once ever.
  const [hint, setHint] = useState<string | null>(null);
  // A death just escaped, shown before the game goes on.
  const [escape, setEscape] = useState<Escape | null>(null);
  // Every choice first checks whether it was a narrow escape.
  const chooseSide = (side: Side) => {
    const found = escapeOf(story, state, side);
    if (found && !choose(story, state, side).endingId) {
      setEscape(found);
      track("near-miss", { chapter: story.id, card: card.id });
    }
    onChoose(side);
  };
  // Finger, buttons and keyboard.
  const swipe = useSwipe(chooseSide, touring || dying || asking || escape !== null);
  // The countdown of a critical card. None while something else holds the screen or the card
  // is already flying, and none for players who turned the effects down.
  const lowEffects = document.documentElement.dataset.effects === "low";
  const timer =
    touring || dying || asking || escape || lowEffects || swipe.leaving
      ? null
      : timerOf(story.id, card.id);
  // The last hour: after 23:00.
  const late = toMinutes(time) >= LAST_HOUR;
  // Heartbeat, hum and hits.
  const { danger, hit } = useGameFeedback(story, state, card.id, late);
  // The effect of a meter running out.
  const effects = useMeterEffects(story, state);
  // The death line shown.
  const hallucination = effects.omen === null ? null : omenText(story, effects.omen, language);
  // The breaking glass is loaded in the background once the game is running.
  useEffect(() => {
    const timer = window.setTimeout(prepareDeath, 2500);
    return () => window.clearTimeout(timer);
  }, []);
  // The places are loaded once; of the cards, only the two that can come next, so a phone on
  // mobile data never downloads the whole chapter at once.
  useEffect(() => {
    for (const place of ["street", "home", "work"]) new Image().src = placePhoto(story.id, place);
  }, [story]);
  useEffect(() => {
    for (const side of ["left", "right"] as const) {
      const next = choose(story, state, side);
      if (next.endingId) continue;
      const upcoming = currentCard(story, next);
      if (upcoming.image) new Image().src = `${imagesOf(story.id)}/${upcoming.image}`;
    }
  }, [story, state]);
  // Background music and ambience change with the card's time, place and the card itself.
  useEffect(() => {
    setScore(card.time, card.place, story.id, card.id);
  }, [card.time, card.place, story.id, card.id]);
  // When the screen closes (death or midnight), the music cuts off at once.
  useEffect(() => () => stopScore(), []);
  // Meters the swiped choice will affect.
  const affected = swipe.side ? Object.keys(card[swipe.side].effects ?? {}) : [];

  // A meter as the player sees it.
  const meterName = (id: string): MeterName => {
    const meter = story.meters.find((item) => item.id === id) ?? story.meters[0];
    return { id: meter.id, label: say(meter.label, language) };
  };

  // The first time a meter drops to 1, say what that means.
  const lowMeter = story.meters.find((meter) => state.meters[meter.id] === 1)?.id ?? null;
  useEffect(() => {
    if (!lowMeter || lowMeterHintSeen()) return;
    markLowMeterHintSeen();
    setHint(lowMeter);
    const timer = window.setTimeout(() => setHint(null), HINT_MS);
    return () => window.clearTimeout(timer);
  }, [lowMeter]);

  const steps: TutorialStep[] = [
    { target: ".play .time", text: TUTORIAL.clock[language] },
    {
      target: ".card.live",
      text: TUTORIAL.swipe[language] + (hasKeyboard() ? TUTORIAL.keys[language] : ""),
      hand: true,
    },
    {
      target: ".meters",
      text: metersText(language, meterName("mind"), meterName("body")),
    },
    { target: ".card.live", text: TUTORIAL.traps[language] },
  ];
  const endTour = () => {
    markTutorialSeen();
    setTouring(false);
  };

  return (
    <div
      className="app"
      data-danger={danger}
      data-mind={effects.mind}
      data-body={effects.body}
      data-late={late}
      data-phase={dayPhase(time)}
      data-look={story.theme ?? "classic"}
      data-dying={dying}
    >
      <PlaceBackdrop src={placePhoto(story.id, card.place)} />
      <Eyelids level={effects.body} />
      <Blink count={effects.blink.count} deep={effects.blink.deep} />
      <HeartPulse active={effects.body > 0} />
      {/* Shake layer: when key changes, the animation starts over. */}
      <div className="play" key={hit.count} data-shake={hit.count > 0}>
        <div className="top">
          {/* When Mind runs out, the clock briefly shows midnight. */}
          <Clock value={effects.clockLie ? "00:00" : shown} lie={effects.clockLie} />
          <Controls
            language={language}
            onLanguage={onLanguage}
            // Not once the death has begun: the death screen is already on its way.
            onMenu={dying ? undefined : onMenu}
            onMenuOpen={setAsking}
          />
        </div>

        {/* Progress of the day: the goal is midnight. */}
        <div className="day" aria-label={UI.goal[language]}>
          <div
            className="day-fill"
            style={{
              width: `${dayProgress(time, story.cards[0].time) * 100}%`,
            }}
          />
          <span className="day-label">
            <span>{UI.goal[language]}</span>
            <span>
              {UI.attempt[language]} {tries}
            </span>
          </span>
        </div>

        <Meters story={story} state={state} language={language} affected={affected} hit={hit.ids} />

        <SwipeCard
          card={card}
          images={imagesOf(story.id)}
          scene={placePhoto(story.id, card.place)}
          after={state.after ? say(state.after, language) : null}
          hallucination={hallucination}
          burst={effects.burst}
          flags={state.flags}
          language={language}
          swipe={swipe}
        />

        {/* Buttons: for people who do not want to swipe. */}
        <div className="choices">
          <button
            className="pick l"
            onClick={() => swipe.fling("left")}
            onMouseEnter={() => swipe.setHover("left")}
            onMouseLeave={() => swipe.setHover(null)}
          >
            ← {say(card.left.label, language)}
          </button>
          <button
            className="pick r"
            onClick={() => swipe.fling("right")}
            onMouseEnter={() => swipe.setHover("right")}
            onMouseLeave={() => swipe.setHover(null)}
          >
            {say(card.right.label, language)} →
          </button>
        </div>
      </div>
      {hint && (
        <p className="hint-toast" role="status" onClick={() => setHint(null)}>
          {lowMeterText(language, meterName(hint))}
        </p>
      )}
      <Pings
        storyId={story.id}
        cardId={card.id}
        flags={state.flags}
        language={language}
        paused={touring || dying || asking || escape !== null}
      />
      {timer && (
        <Countdown
          key={card.id}
          timer={timer}
          language={language}
          onTimeout={() => {
            track("timeout", { chapter: story.id, card: card.id });
            swipe.fling(timer.side);
          }}
        />
      )}
      {escape && (
        <NearMiss
          story={story}
          escape={escape}
          language={language}
          onDone={() => setEscape(null)}
        />
      )}
      {dying && moment && <DeathMomentOverlay time={shown} moment={moment} />}
      {touring && <Tutorial steps={steps} language={language} onDone={endTour} />}
    </div>
  );
}
