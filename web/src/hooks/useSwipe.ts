// React araçları.
import { useEffect, useRef, useState } from "react";
// Sesler.
import { vibrate } from "../audio/haptics";
import { sfx } from "../audio/sfx";
import { unlockAudio } from "../audio/synth";
// Tip.
import type { Side } from "../game/types";

// Karar eşiği: Kart bu kadar piksel kayarsa seçim yapılmış sayılır.
const THRESHOLD = 80;
// A quick flick also counts, even if the card moved less than the threshold (pixels per millisecond).
const FLICK_SPEED = 0.45;
// A flick still has to move the card a little, so a tap is never a choice.
const FLICK_MIN = 30;
// Kartın uçuş süresi. Must match the .card.live[data-leaving] transition in play.css.
const FLING_MS = 320;

// Hareket azaltma tercihi açık mı?
const prefersCalm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Where the card is and how it is held.
export type CardPose = {
  dx: number;
  dy: number;
  // Flying off the screen to this side.
  leaving: Side | null;
};

// Largest tilt while the card is dragged. The card fills the screen, so it only leans a little.
const MAX_TILT = 4;

// The CSS transform of the card: it follows the finger sideways with a small lean, and when thrown
// it slides off the screen in a straight line. Being lifted while held is done in CSS (scale), so
// that the lift can ease in while the card itself follows the finger with no delay at all.
export function cardTransform({ dx, dy, leaving }: CardPose, screenWidth: number): string {
  if (leaving) {
    const dir = leaving === "right" ? 1 : -1;
    return (
      `translate3d(${dir * Math.round(screenWidth * 1.15)}px, ${Math.round(dy * 0.2)}px, 0) ` +
      `rotate(${dir * MAX_TILT}deg) scale(0.92)`
    );
  }
  const tilt = Math.max(-MAX_TILT, Math.min(MAX_TILT, dx / 60));
  return `translate3d(${dx}px, ${Math.round(dy * 0.15)}px, 0) rotate(${Number(tilt.toFixed(2))}deg)`;
}

// Kart kaydırma davranışı: Parmak, düğme ve ok tuşları hepsi buradan geçer.
// locked: While the tutorial is open, the card can't be chosen.
export function useSwipe(onChoose: (side: Side) => void, locked = false) {
  // Kartın konumu: Parmak kadar kayar.
  const [dx, setDx] = useState(0);
  const [dy, setDy] = useState(0);
  // Parmak kartta mı?
  const [moving, setMoving] = useState(false);
  // Kart uçuyor mu? Uçarken yeni dokunuş alınmaz.
  const [leaving, setLeaving] = useState<Side | null>(null);
  // Farenin üzerinde durduğu seçim. Tarayıcıda kaydırmadan önizleme sağlar.
  const [hover, setHover] = useState<Side | null>(null);
  // Parmağın başladığı yer.
  const start = useRef({ x: 0, y: 0 });
  // The last two finger positions, to know how fast the card was thrown.
  const trail = useRef<{ x: number; t: number }[]>([]);
  // Karar eşiğini geçti mi? Tık sesi bir kez çalsın diye.
  const past = useRef(false);
  // The latest distance, read on release: fast flicks end before React has drawn the last move.
  const lastDx = useRef(0);
  // A finger is on the card, known at once without waiting for React to draw.
  const held = useRef(false);
  // The finger's latest position, drawn once per screen frame. Phones report touches faster than
  // the screen refreshes; drawing every report made the card shake.
  const pending = useRef<{ dx: number; dy: number } | null>(null);
  const frame = useRef(0);

  // Kartı uçurur, sonra seçimi uygular.
  const fling = (side: Side) => {
    // Uçarken tekrar seçilemez.
    if (leaving || locked) return;
    // Ses motorunu garantiye al.
    unlockAudio();
    // Hışırtı ve küçük titreşim.
    sfx.swipe();
    vibrate(15);
    setLeaving(side);
    // Animasyon bitince seçimi uygula.
    window.setTimeout(
      () => {
        setLeaving(null);
        setDx(0);
        setDy(0);
        setHover(null);
        past.current = false;
        onChoose(side);
      },
      prefersCalm() ? 0 : FLING_MS,
    );
  };

  // Klavyedeki ok tuşları.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") fling("left");
      if (event.key === "ArrowRight") fling("right");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Speed of the finger over the last moment, in pixels per millisecond.
  const speed = () => {
    const points = trail.current;
    if (points.length < 2) return 0;
    const [a, b] = [points[0], points[points.length - 1]];
    return b.t > a.t ? (b.x - a.x) / (b.t - a.t) : 0;
  };

  // Kartın üzerine bağlanacak parmak olayları.
  const handlers = {
    onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => {
      // Uçarken dokunma yok.
      if (leaving || locked) return;
      held.current = true;
      setMoving(true);
      start.current = { x: event.clientX, y: event.clientY };
      trail.current = [{ x: event.clientX, t: performance.now() }];
      unlockAudio();
      event.currentTarget.setPointerCapture?.(event.pointerId);
    },
    onPointerMove: (event: React.PointerEvent<HTMLDivElement>) => {
      // Parmak kartta değilse geç.
      if (!held.current) return;
      const moved = event.clientX - start.current.x;
      lastDx.current = moved;
      pending.current = { dx: moved, dy: event.clientY - start.current.y };
      if (!frame.current) {
        frame.current = requestAnimationFrame(() => {
          frame.current = 0;
          if (!held.current || !pending.current) return;
          setDx(pending.current.dx);
          setDy(pending.current.dy);
        });
      }
      // Keep only the last 100 ms of movement.
      const now = performance.now();
      trail.current = [...trail.current, { x: event.clientX, t: now }].filter(
        (point) => now - point.t < 100,
      );
      // Eşik geçilince tık.
      const over = Math.abs(moved) > THRESHOLD;
      if (over && !past.current) {
        sfx.snap();
        vibrate(8);
      }
      past.current = over;
    },
    onPointerUp: () => {
      // Parmak kalktı.
      if (!held.current) return;
      held.current = false;
      setMoving(false);
      const moved = lastDx.current;
      lastDx.current = 0;
      const thrown = Math.abs(speed()) > FLICK_SPEED && Math.abs(moved) > FLICK_MIN;
      if (Math.abs(moved) > THRESHOLD || thrown) fling(moved > 0 ? "right" : "left");
      else {
        // Springs back to the middle.
        setDx(0);
        setDy(0);
      }
    },
    onPointerCancel: () => {
      held.current = false;
      lastDx.current = 0;
      setMoving(false);
      setDx(0);
      setDy(0);
    },
  };

  // Kartın anlık dönüşümü. Pointing at a choice on a computer does not move the card:
  // the choice is only stamped on it.
  const transform = cardTransform({ dx, dy, leaving }, window.innerWidth);
  // How far the card has been pulled, from 0 to 1.
  const pull = leaving ? 1 : Math.min(1, Math.abs(dx) / 220);

  // Sürüklenen yön. Küçük titremeler sayılmaz.
  const side: Side | null = Math.abs(dx) > 14 ? (dx > 0 ? "right" : "left") : hover;

  // Ekranın ihtiyacı olanları döndür.
  return { dx, side, moving, leaving, pull, transform, handlers, fling, setHover };
}
