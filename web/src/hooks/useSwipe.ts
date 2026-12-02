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
  // Held by its top half: a card held at the top swings like paper, the other way round from the bottom.
  top: boolean;
  // A finger is on the card.
  held: boolean;
  // Flying off the table to this side.
  leaving: Side | null;
};

// The CSS transform of the card: it follows the finger, turns in 3D like a sheet of paper and lifts a little while held.
export function cardTransform(
  { dx, dy, top, held, leaving }: CardPose,
  screenWidth: number,
): string {
  if (leaving) {
    const dir = leaving === "right" ? 1 : -1;
    // Off the screen, falling a little, spinning the way it was thrown.
    return (
      `translate3d(${dir * (screenWidth + 200)}px, ${dy + 140}px, 0) ` +
      `rotate(${dir * (top ? 32 : -32)}deg) rotateY(${dir * 28}deg)`
    );
  }
  const swing = (dx / 16) * (top ? 1 : -1);
  const turn = Math.max(-22, Math.min(22, dx / 9));
  const lean = Math.max(-8, Math.min(8, -dy / 14));
  const lift = held ? 1.03 : 1;
  return (
    `translate3d(${dx}px, ${dy * 0.35}px, 0) rotate(${swing}deg) ` +
    `rotateY(${turn}deg) rotateX(${lean}deg) scale(${lift})`
  );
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
  // Held by the top half of the card.
  const [top, setTop] = useState(true);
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
      const rect = event.currentTarget.getBoundingClientRect();
      setTop(event.clientY < rect.top + rect.height / 2);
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
      setDx(moved);
      lastDx.current = moved;
      setDy(event.clientY - start.current.y);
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

  // Kartın anlık dönüşümü. On a computer, pointing at a choice leans the card towards it.
  const hoverShift = !moving && hover ? (hover === "right" ? 22 : -22) : 0;
  const transform = cardTransform(
    { dx: dx + hoverShift, dy, top, held: moving, leaving },
    window.innerWidth,
  );
  // How far the card has been pulled, from 0 to 1. The card behind rises as it is uncovered.
  const pull = leaving ? 1 : Math.min(1, Math.abs(dx + hoverShift) / 220);

  // Sürüklenen yön. Küçük titremeler sayılmaz.
  const side: Side | null = Math.abs(dx) > 14 ? (dx > 0 ? "right" : "left") : hover;

  // Ekranın ihtiyacı olanları döndür.
  return { dx, side, moving, leaving, pull, transform, handlers, fling, setHover };
}
