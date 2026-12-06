// The moment of death: the phone's glass cracks, every sound stops and the clock freezes in red.
import { useEffect, useMemo } from "react";
import { vibrate } from "../audio/haptics";
import { setDrone, setHeartbeat } from "../audio/ambience";
import { stopMoods } from "../audio/moods";
import { stopScore } from "../audio/score";
import { sfx } from "../audio/sfx";

// How long the crack stays before the death screen opens.
export const CRACK_MS = 1700;

type Point = [number, number];

// A crack pattern in a 100 x 100 box: rays from the point of impact, each bending a little,
// and short rings between neighbouring rays, like broken phone glass.
export function crackLines(random: () => number = Math.random): string[] {
  const impact: Point = [30 + random() * 40, 22 + random() * 30];
  const rays = 9 + Math.floor(random() * 4);
  const lines: string[] = [];
  const joints: Point[][] = [];
  for (let i = 0; i < rays; i++) {
    const angle = (i / rays) * Math.PI * 2 + random() * 0.4;
    let [x, y] = impact;
    const points: Point[] = [[x, y]];
    let heading = angle;
    for (let step = 0; step < 5; step++) {
      heading += (random() - 0.5) * 0.5;
      const length = 8 + random() * 18;
      x += Math.cos(heading) * length;
      y += Math.sin(heading) * length * 1.6;
      points.push([x, y]);
    }
    joints.push(points);
    lines.push("M" + points.map(([px, py]) => `${px.toFixed(1)} ${py.toFixed(1)}`).join(" L"));
  }
  // Rings: join the second and third joints of each ray to the next ray.
  for (let i = 0; i < rays; i++) {
    const next = joints[(i + 1) % rays];
    for (const at of [1, 2]) {
      if (random() < 0.6) {
        const [ax, ay] = joints[i][at];
        const [bx, by] = next[at];
        lines.push(`M${ax.toFixed(1)} ${ay.toFixed(1)} L${bx.toFixed(1)} ${by.toFixed(1)}`);
      }
    }
  }
  return lines;
}

export function DeathCrack({ time }: { time: string }) {
  // One pattern per death.
  const lines = useMemo(() => crackLines(), []);
  // The second the clock stopped at.
  const seconds = useMemo(() => String(Math.floor(Math.random() * 60)).padStart(2, "0"), []);

  useEffect(() => {
    // Silence first, then the glass.
    stopScore(0.02);
    stopMoods();
    setHeartbeat(0);
    setDrone(0);
    sfx.crack();
    vibrate([40, 30, 160]);
  }, []);

  return (
    <div className="crack" aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        {lines.map((line, i) => (
          <path key={i} d={line} pathLength={1} style={{ animationDelay: `${i * 12}ms` }} />
        ))}
      </svg>
      <p className="crack-time">
        {time}
        <small>:{seconds}</small>
      </p>
    </div>
  );
}
