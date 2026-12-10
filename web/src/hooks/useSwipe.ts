import { useEffect, useRef, useState } from "react";
import { vibrate } from "../audio/haptics";
import { sfx } from "../audio/sfx";
import { unlockAudio } from "../audio/synth";
import type { Side } from "../game/types";

// Decision line: if the card moves this many pixels, the choice is made.
const THRESHOLD = 80;
// A quick flick also counts, even if the card moved less than the threshold (pixels per millisecond).
const FLICK_SPEED = 0.45;
// A flick still has to move the card a little, so a tap is never a choice.
const FLICK_MIN = 30;
// How long the card flies. Must match the .card.live[data-leaving] transition in play.css.
const FLING_MS = 320;

// Does the player prefer reduced motion?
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

// Card swipe behaviour: finger, buttons and arrow keys all go through here.
// locked: While the tutorial is open, the card can't be chosen.
export function useSwipe(onChoose: (side: Side) => void, locked = false) {
  // The card's position: it moves with the finger.
  const [dx, setDx] = useState(0);
  const [dy, setDy] = useState(0);
  // Is a finger on the card?
  const [moving, setMoving] = useState(false);
  // Is the card flying? No new touch is taken while it flies.
  const [leaving, setLeaving] = useState<Side | null>(null);
  // The choice the mouse is over. Gives a preview without swiping in a browser.
  const [hover, setHover] = useState<Side | null>(null);
  // Where the finger started.
  const start = useRef({ x: 0, y: 0 });
  // The last two finger positions, to know how fast the card was thrown.
  const trail = useRef<{ x: number; t: number }[]>([]);
  // Did it cross the decision line? So the tick plays only once.
  const past = useRef(false);
  // The latest distance, read on release: fast flicks end before React has drawn the last move.
  const lastDx = useRef(0);
  // A finger is on the card, known at once without waiting for React to draw.
  const held = useRef(false);
  // The finger's latest position, drawn once per screen frame. Phones report touches faster than
  // the screen refreshes; drawing every report made the card shake.
  const pending = useRef<{ dx: number; dy: number } | null>(null);
  const frame = useRef(0);

  // Flies the card away, then applies the choice.
  const fling = (side: Side) => {
    // No choosing again while it flies.
    if (leaving || locked) return;
    // Make sure the audio engine is on.
    unlockAudio();
    // A swish and a small vibration.
    sfx.swipe();
    vibrate(15);
    setLeaving(side);
    // Apply the choice when the animation ends.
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

  // Arrow keys on the keyboard.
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

  // Pointer events bound to the card.
  const handlers = {
    onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => {
      // No touch while flying.
      if (leaving || locked) return;
      held.current = true;
      setMoving(true);
      start.current = { x: event.clientX, y: event.clientY };
      trail.current = [{ x: event.clientX, t: performance.now() }];
      unlockAudio();
      event.currentTarget.setPointerCapture?.(event.pointerId);
    },
    onPointerMove: (event: React.PointerEvent<HTMLDivElement>) => {
      // Skip if the finger is not on the card.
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
      // A tick when the line is crossed.
      const over = Math.abs(moved) > THRESHOLD;
      if (over && !past.current) {
        sfx.snap();
        vibrate(8);
      }
      past.current = over;
    },
    onPointerUp: () => {
      // The finger lifted.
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

  // The card's current transform. Pointing at a choice on a computer does not move the card:
  // the choice is only stamped on it.
  const transform = cardTransform({ dx, dy, leaving }, window.innerWidth);
  // How far the card has been pulled, from 0 to 1.
  const pull = leaving ? 1 : Math.min(1, Math.abs(dx) / 220);

  // The direction dragged. Small jitters do not count.
  const side: Side | null = Math.abs(dx) > 14 ? (dx > 0 ? "right" : "left") : hover;

  // Return what the screen needs.
  return { dx, side, moving, leaving, pull, transform, handlers, fling, setHover };
}
