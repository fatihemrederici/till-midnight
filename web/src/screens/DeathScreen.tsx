// The death screen: the moment you died burnt red, the clock stopped in red, and the
// chain of choices that led here, with the photos of the moments the traps were set and the
// warnings you got on your phone.
import { useEffect, useState } from "react";
import { track } from "../analytics/track";
import { setDrone, setHeartbeat } from "../audio/ambience";
import { vibrate } from "../audio/haptics";
import { sfx } from "../audio/sfx";
import { Controls } from "../components/Controls";
import { FeedbackLink } from "../components/FeedbackLink";
import type { DeathMoment } from "../components/DeathMoment";
import { pingFor } from "../components/Pings";
import { cardPhoto } from "../data/images";
import { shareDeath } from "../data/share";
import { deathChain } from "../game/engine";
import type { Ending, GameState, RunStats } from "../game/types";
import { say } from "../i18n/languages";
import { DEATH, UI } from "../i18n/ui";
import type { ScreenProps } from "./types";

// The chain appears step by step, after the title has landed.
const CHAIN_DELAY_MS = 1100;
const CHAIN_STEP_MS = 650;
// A percentage of few runs would mislead, so it only shows after this many.
const MIN_RUNS_FOR_SHARE = 20;

export function DeathScreen({
  story,
  language,
  onLanguage,
  ending,
  state,
  stats,
  found,
  tries,
  moment,
  rewindTo,
  onRewind,
  onStartOver,
  onDeaths,
  onChapters,
}: ScreenProps & {
  ending: Ending;
  state: GameState;
  stats: RunStats | null;
  found: number;
  // Which try this was: the number of the report.
  tries: number;
  // The second the clock stopped at.
  moment: DeathMoment | null;
  // The time of the card a rewind goes back to, or null when only the whole day can start over.
  rewindTo: string | null;
  onRewind: () => void;
  onStartOver: () => void;
  onDeaths: () => void;
  onChapters: () => void;
}) {
  const steps = deathChain(story, state.choices);
  // How many steps of the chain are showing.
  const [shown, setShown] = useState(0);
  // A short note after sharing on a computer.
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    sfx.death();
    vibrate([120, 60, 260]);
    setHeartbeat(0);
    setDrone(0.03);
    const timers = steps.map((_, i) =>
      window.setTimeout(
        () => {
          setShown(i + 1);
          sfx.chain();
        },
        CHAIN_DELAY_MS + i * CHAIN_STEP_MS,
      ),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
    // Only when the screen opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const total = story.deaths.length;
  const share =
    stats && stats.runs >= MIN_RUNS_FOR_SHARE
      ? Math.round((100 * stats.sameEnding) / stats.runs)
      : null;
  // The card you died on: its photo is behind everything.
  const card = story.cards[state.index] ?? story.cards[0];
  const photo = cardPhoto(story.id, card);
  const time = steps.at(-1)?.time ?? card.time;
  const seconds = moment?.seconds ?? "00";
  // A meter death has no trap, so no warning belongs to it.
  const trapDeath = !story.meters.some((meter) => Object.values(meter.endings).includes(ending.id));

  const onShare = async () => {
    track("share", { chapter: story.id, ending: ending.id, x: "death" });
    const result = await shareDeath({
      photo,
      time: `${time}:${seconds}`,
      title: say(ending.title, language),
      text: say(ending.text, language),
      language,
    });
    if (result === "saved") setNote(DEATH.shared[language]);
  };

  return (
    <div className="app death">
      <div className="death-photo" aria-hidden="true">
        <img src={photo} alt="" />
      </div>
      <Controls language={language} onLanguage={onLanguage} />

      <main className="death-report">
        <p className="death-head">
          {UI.report[language]} · {UI.attempt[language]} {tries}
        </p>
        <p className="death-clock" aria-label={`${UI.timeOfDeath[language]} ${time}`}>
          {time}
          <small>:{seconds}</small>
        </p>
        <p className="death-clock-label">{UI.timeOfDeath[language]}</p>
        <h1 className="death-title">{say(ending.title, language)}</h1>
        <p className="death-text">{say(ending.text, language)}</p>

        <h2 className="death-chain-label">{UI.chain[language]}</h2>
        <ol className="death-chain">
          {steps.map((step, i) => {
            const last = i === steps.length - 1;
            // The warning that came on the phone at that card, if any.
            const ping = pingFor(story.id, step.card.id, step.flags);
            const warning = trapDeath && ping?.warns && ping.text ? ping : null;
            return (
              <li key={i} data-on={i < shown} data-last={last}>
                <span className="death-step-time">{step.time}</span>
                <div className="death-step-body">
                  <p>{say(step.text, language)}</p>
                  {warning && (
                    <div className="death-warning" data-kind={warning.kind}>
                      <span className="ping-icon" aria-hidden="true" />
                      <span>
                        <b>{say(warning.from, language)}</b> {say(warning.text!, language)}
                      </span>
                      <em>{DEATH.warned[language]}</em>
                    </div>
                  )}
                </div>
                {/* The photo of the moment the trap was set. The last one is the background. */}
                {!last && step.card.image && (
                  <img
                    className="death-step-photo"
                    src={cardPhoto(story.id, step.card)}
                    alt=""
                    style={{ rotate: `${i % 2 ? 3 : -3}deg` }}
                  />
                )}
              </li>
            );
          })}
        </ol>
        <p className="death-hint" data-on={shown >= steps.length}>
          {say(ending.hint, language)}
        </p>

        <div className="death-actions">
          {rewindTo && (
            <button className="death-rewind" onClick={onRewind}>
              <span aria-hidden="true">⟲</span>{" "}
              {DEATH.rewindTo[language].replace("{time}", rewindTo)}
            </button>
          )}
          <button className={rewindTo ? "death-again" : "death-rewind"} onClick={onStartOver}>
            {rewindTo ? DEATH.startOver[language] : UI.rewind[language]}
          </button>
          <button className="death-share" onClick={onShare}>
            {DEATH.share[language]}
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
          {share !== null && (
            <p className="death-stats">
              {UI.shareOfPlayers[language].replace("{percent}", String(share))}
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
