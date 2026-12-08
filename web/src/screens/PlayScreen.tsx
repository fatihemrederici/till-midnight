// Dil ve ses düğmeleri.
import { Controls } from "../components/Controls";
// Göstergeler.
import { Meters } from "../components/Meters";
// Kaydırılan kart.
import { SwipeCard } from "../components/SwipeCard";
// The photo of the place behind the cards.
import { PlaceBackdrop } from "../components/PlaceBackdrop";
// Motor.
import { choose, currentCard } from "../game/engine";
// Biten göstergelerin ekran etkileri.
import { Blink, Eyelids, HeartPulse } from "../components/MeterEffects";
// Saat hesapları.
import { dayPhase, dayProgress, toMinutes } from "../game/clock";
// Çevrilen rakamlı saat.
import { Clock } from "../components/Clock";
// Ölüm cümlesinin metni.
import { omenText } from "../game/omens";
// Tipler.
import type { GameState, Side } from "../game/types";
// Sesli geri bildirim.
import { useGameFeedback } from "../hooks/useGameFeedback";
// Biten göstergelerin etkisi.
import { useMeterEffects } from "../hooks/useMeterEffects";
// Kaydırma davranışı.
import { useSwipe } from "../hooks/useSwipe";
// Dil yardımcısı.
import { say } from "../i18n/languages";
// Yazılar.
import { UI } from "../i18n/ui";
// Ortak özellikler.
import type { ScreenProps } from "./types";
// Fotoğrafları önceden yüklemek için.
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
// Photo addresses.
import { imagesOf, placePhoto } from "../data/images";
// Phone notifications and the cracked screen of death.
import { Pings } from "../components/Pings";
import { type DeathMoment, DeathMomentOverlay, prepareDeath } from "../components/DeathMoment";
// Arka plan müziği.
import { setScore, stopScore } from "../audio/score";

// Son saatin başladığı dakika: 23:00.
const LAST_HOUR = 23 * 60;
// How long the low meter hint stays on screen.
const HINT_MS = 6000;

// Devices with a mouse also get the arrow keys explained.
const hasKeyboard = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;

// Oyun ekranı: Saat, göstergeler ve kaydırılan kart.
export function PlayScreen({
  story,
  language,
  onLanguage,
  state,
  tries,
  onChoose,
  dying = false,
  moment = null,
}: ScreenProps & {
  state: GameState;
  tries: number;
  onChoose: (side: Side) => void;
  // The last choice killed the player: the screen cracks before the death screen opens.
  dying?: boolean;
  // The second the clock stopped at.
  moment?: DeathMoment | null;
}) {
  // Şu anki kart.
  const card = currentCard(story, state);
  // Kartın gerçek saati ve ekranda görünen saati. Mutfak saati gibi yalan söyleyebilir.
  const time = card.time;
  const shown = card.shownTime ?? time;
  // The tutorial shows in the player's first game, until they finish or skip it.
  const [touring, setTouring] = useState(() => !tutorialSeen());
  // The low meter hint, shown once ever.
  const [hint, setHint] = useState<string | null>(null);
  // Parmak, düğme ve klavye.
  const swipe = useSwipe(onChoose, touring || dying);
  // Son saat: 23:00'ten sonra.
  const late = toMinutes(time) >= LAST_HOUR;
  // Kalp, uğultu ve darbe.
  const { danger, hit } = useGameFeedback(story, state, card.id, late);
  // Biten göstergenin etkisi.
  const effects = useMeterEffects(story, state);
  // Görünen ölüm cümlesi.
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
  // Arka plan müziği ve ortam sesi kartın saatine ve yerine göre değişir.
  useEffect(() => {
    setScore(card.time, card.place);
  }, [card.time, card.place]);
  // Ekrandan çıkınca (ölüm ya da gece yarısı) müzik bir anda kesilir.
  useEffect(() => () => stopScore(), []);
  // Kaydırılan seçimin etkileyeceği göstergeler.
  const affected = swipe.side ? Object.keys(card[swipe.side].effects ?? {}) : [];

  // A meter as the player sees it.
  const meterName = (id: string): MeterName => {
    const meter = story.meters.find((item) => item.id === id) ?? story.meters[0];
    return { emoji: meter.emoji, label: say(meter.label, language) };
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
      {/* Sarsıntı katmanı: key değişince animasyon baştan başlar. */}
      <div className="play" key={hit.count} data-shake={hit.count > 0}>
        <div className="top">
          {/* Akıl bitince saat bir an gece yarısını gösterir. */}
          <Clock value={effects.clockLie ? "00:00" : shown} lie={effects.clockLie} />
          <Controls language={language} onLanguage={onLanguage} />
        </div>

        {/* Günün ilerlemesi: Hedef gece yarısı. */}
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

        {/* Düğmeler: Kaydırmak istemeyenler için. */}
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
        paused={touring || dying}
      />
      {dying && moment && <DeathMomentOverlay time={shown} moment={moment} />}
      {touring && <Tutorial steps={steps} language={language} onDone={endTour} />}
    </div>
  );
}
