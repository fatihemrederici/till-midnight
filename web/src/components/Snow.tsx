// Slow falling snow on a canvas, drawn behind the title screen.
// Stops when the tab is hidden, and is not drawn at all for players who want less motion.
import { useEffect, useRef } from "react";

// Number of flakes on a large screen. Small screens get fewer.
const FLAKES = 140;

type Flake = { x: number; y: number; r: number; speed: number; drift: number; phase: number };

export function Snow() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    const calm =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.dataset.effects === "low";
    if (!element || !context || calm) return;

    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = element.clientWidth;
      height = element.clientHeight;
      element.width = width * ratio;
      element.height = height * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.round(FLAKES * Math.min(1, (width * height) / (1440 * 900)));
      flakes = Array.from({ length: Math.max(40, count) }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        // Near flakes are bigger and faster than far ones.
        r: 0.6 + Math.random() * 2.2,
        speed: 0.2 + Math.random() * 0.7,
        drift: 0.2 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
      }));
    };
    resize();
    window.addEventListener("resize", resize);

    let frame = 0;
    let last = performance.now();
    const draw = (now: number) => {
      const step = Math.min(3, (now - last) / 16.7);
      last = now;
      context.clearRect(0, 0, width, height);
      for (const flake of flakes) {
        flake.y += flake.speed * flake.r * step;
        flake.x += Math.sin(now / 1800 + flake.phase) * flake.drift * step;
        if (flake.y > height + 4) {
          flake.y = -4;
          flake.x = Math.random() * width;
        }
        context.globalAlpha = 0.25 + flake.r / 4;
        context.beginPath();
        context.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
        context.fillStyle = "#f3e6cc";
        context.fill();
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    // No drawing while the tab is in the background.
    const onVisibility = () => {
      cancelAnimationFrame(frame);
      if (!document.hidden) {
        last = performance.now();
        frame = requestAnimationFrame(draw);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return <canvas className="snow" ref={canvas} aria-hidden="true" />;
}
