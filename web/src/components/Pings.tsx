// Phone notifications sliding in from the top: messages, calls, news and the battery.
// They look and sound like the player's own phone, so the story leaks into real life for a moment.
import { useEffect, useRef, useState } from "react";
import { vibrate } from "../audio/haptics";
import { sfx } from "../audio/sfx";
import { holds } from "../game/engine";
import type { Condition, Language } from "../game/types";
import { say } from "../i18n/languages";
import { type Ping, type PingKind, PINGS } from "../i18n/pings";
import { PHONE } from "../i18n/ui";

// A new card is read first, then the phone goes off.
const DELAY_MS = 1400;
// How long each kind stays before it slides away. A call rings, then turns into a missed call.
const STAY_MS: Record<PingKind, number> = {
  message: 5200,
  news: 5200,
  battery: 3800,
  missed: 3800,
  call: 6000,
};
const MISSED_MS = 2600;
// Time between two rings of a call.
const RING_EVERY_MS = 1800;

// The notification for this card, if any.
export function pingFor(storyId: string, cardId: string, flags: Condition): Ping | null {
  return (
    (PINGS[storyId] ?? []).find((ping) => ping.card === cardId && holds(ping.when, flags)) ?? null
  );
}

// Plays the sound and the buzz of a notification.
function alert(kind: PingKind) {
  if (kind === "call") return;
  if (kind === "message" || kind === "missed") sfx.message();
  if (kind === "news") sfx.news();
  if (kind === "battery") sfx.battery();
  vibrate([70, 60, 70]);
}

// The notification banner of the current card. paused: nothing shows while the tutorial is open.
export function Pings({
  storyId,
  cardId,
  flags,
  language,
  paused,
}: {
  storyId: string;
  cardId: string;
  flags: Condition;
  language: Language;
  paused: boolean;
}) {
  const [shown, setShown] = useState<Ping | null>(null);
  // A call that nobody answered becomes a missed call.
  const [missed, setMissed] = useState(false);
  // Answered: only static on the line, then it hangs up.
  const [answered, setAnswered] = useState(false);
  // Leaving: slides back up before it is removed.
  const [leaving, setLeaving] = useState(false);
  // Flags are read when the card arrives, not every time they change.
  const flagsNow = useRef(flags);
  flagsNow.current = flags;
  const timers = useRef<number[]>([]);

  const clear = () => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
  };
  const later = (ms: number, action: () => void) => {
    timers.current.push(window.setTimeout(action, ms));
  };
  // Slides the banner away, then removes it.
  const dismiss = () => {
    clear();
    setLeaving(true);
    later(350, () => {
      setShown(null);
      setLeaving(false);
      setMissed(false);
      setAnswered(false);
    });
  };
  // Answering stops the ringing and plays static on the line.
  const answer = () => {
    clear();
    setAnswered(true);
    sfx.static();
    later(500, sfx.static);
    later(1600, dismiss);
  };

  useEffect(() => {
    clear();
    setShown(null);
    setLeaving(false);
    setMissed(false);
    setAnswered(false);
    const ping = paused ? null : pingFor(storyId, cardId, flagsNow.current);
    if (!ping) return clear;
    later(DELAY_MS, () => {
      setShown(ping);
      alert(ping.kind);
      if (ping.kind === "call") {
        // Rings until it gives up.
        for (let at = 0; at < STAY_MS.call; at += RING_EVERY_MS) {
          later(at, () => {
            sfx.ring();
            vibrate([400, 200, 400]);
          });
        }
        later(STAY_MS.call, () => {
          setMissed(true);
          sfx.message();
        });
        later(STAY_MS.call + MISSED_MS, dismiss);
      } else {
        later(STAY_MS[ping.kind], dismiss);
      }
    });
    return clear;
    // A new card brings its own notification.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storyId, cardId, paused]);

  if (!shown) return null;
  const kind: PingKind = shown.kind === "call" && missed ? "missed" : shown.kind;
  const ringing = kind === "call" && !answered;
  const body = answered
    ? PHONE.ended[language]
    : ringing
      ? PHONE.calling[language]
      : kind === "missed"
        ? PHONE.missed[language]
        : shown.text
          ? say(shown.text, language)
          : "";

  return (
    <div
      className="ping"
      data-kind={kind}
      data-ringing={ringing}
      data-leaving={leaving}
      role="status"
      aria-live="polite"
      // A tap or a flick upwards puts it away.
      onClick={ringing ? undefined : dismiss}
    >
      <span className="ping-icon" aria-hidden="true" />
      <span className="ping-body">
        <span className="ping-head">
          <b>{say(shown.from, language)}</b>
          <span>{PHONE.now[language]}</span>
        </span>
        {body && <span className="ping-text">{body}</span>}
      </span>
      {ringing && (
        <span className="ping-call">
          <button className="ping-no" aria-label={PHONE.decline[language]} onClick={dismiss} />
          <button className="ping-yes" aria-label={PHONE.accept[language]} onClick={answer} />
        </span>
      )}
    </div>
  );
}
