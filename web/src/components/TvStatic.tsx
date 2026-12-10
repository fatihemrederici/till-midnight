import { useEffect, useRef, useState } from "react";
import { sfx } from "../audio/sfx";

// How long the static lasts.
export const STATIC_MS = 240;
// Low resolution: scaled up, it looks like old TV snow.
const WIDTH = 120;
// Colours of the coloured static.
const COLORS = [
  "#ff0040",
  "#00ff66",
  "#2060ff",
  "#00e5ff",
  "#ff00d0",
  "#ffe600",
  "#ffffff",
  "#000000",
];

// Short, coloured TV static. Covers only the text under it, then fades.
export function TvStatic({ sound }: { sound: boolean }) {
  // The surface to draw on.
  const canvas = useRef<HTMLCanvasElement>(null);
  // Is the time up?
  const [done, setDone] = useState(false);

  useEffect(() => {
    // Sound: TV hiss. Silent on the way back; otherwise it hisses twice every five seconds.
    if (sound) sfx.static();
    // Surface and drawing area.
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    // Pixel count from the text's aspect ratio.
    const height = Math.max(
      8,
      Math.round((WIDTH * element.clientHeight) / Math.max(1, element.clientWidth)),
    );
    element.width = WIDTH;
    element.height = height;
    // Start time.
    const started = performance.now();
    // Draw new snow every frame.
    let frame = requestAnimationFrame(function draw(time) {
      for (let y = 0; y < height; y++) {
        // Some rows become single-colour lines from signal slip.
        const band =
          Math.random() < 0.06 ? COLORS[Math.floor(Math.random() * COLORS.length)] : null;
        for (let x = 0; x < WIDTH; x++) {
          context.fillStyle = band ?? COLORS[Math.floor(Math.random() * COLORS.length)];
          context.fillRect(x, y, 1, 1);
        }
      }
      // Stop when the time is up.
      if (time - started < STATIC_MS) frame = requestAnimationFrame(draw);
      else setDone(true);
    });
    return () => cancelAnimationFrame(frame);
    // Only on first mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // If the time is up, draw nothing.
  if (done) return null;
  return <canvas className="tv-static" ref={canvas} aria-hidden="true" />;
}
