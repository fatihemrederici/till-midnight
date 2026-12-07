// Broken phone glass, drawn from a seed so the same crack can be shown again: on the death screen
// and on the picture the player shares.
//
// How real glass breaks: a small crushed spot where it was hit, cracks running out from it that
// zigzag, branch and get thinner, and rings of cracks between them. Every crack has a bright edge
// and a dark one, which is what makes the glass look thick.

export type Point = [number, number];

// One crack: its points, how thick it is and when it appears (milliseconds after the hit).
export type CrackLine = { points: Point[]; width: number; delay: number };
// One piece of glass between cracks, lit or shaded.
export type Shard = { points: Point[]; light: number };
export type Crack = { impact: Point; lines: CrackLine[]; shards: Shard[] };

// A small random number generator: the same seed always gives the same crack.
export function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

// The vertex of a crack closest to a distance from the point of impact.
function at(points: Point[], impact: Point, radius: number): Point {
  let best = points[0];
  let gap = Infinity;
  for (const point of points) {
    const off = Math.abs(Math.hypot(point[0] - impact[0], point[1] - impact[1]) - radius);
    if (off < gap) {
      gap = off;
      best = point;
    }
  }
  return best;
}

// The whole crack for a screen of this size.
export function crackGeometry(seed: number, width: number, height: number): Crack {
  const random = seeded(seed);
  const between = (low: number, high: number) => low + random() * (high - low);
  const impact: Point = [width * between(0.3, 0.7), height * between(0.2, 0.48)];
  const reach = Math.max(
    ...[
      [0, 0],
      [width, 0],
      [0, height],
      [width, height],
    ].map(([x, y]) => Math.hypot(x - impact[0], y - impact[1])),
  );
  const core = between(14, 24);
  const lines: CrackLine[] = [];
  const shards: Shard[] = [];

  // The rays: cracks running out from the crushed spot.
  const count = 11 + Math.floor(random() * 6);
  const rays: { points: Point[]; length: number }[] = [];
  for (let i = 0; i < count; i++) {
    const base = (i / count) * Math.PI * 2 + between(-0.35, 0.35) * ((Math.PI * 2) / count);
    const length = reach * between(0.3, 1.05);
    let heading = base;
    let point: Point = [impact[0] + Math.cos(base) * core, impact[1] + Math.sin(base) * core];
    const points: Point[] = [point];
    let travelled = core;
    while (travelled < length) {
      // Steps grow with the distance, and the crack keeps roughly to its direction.
      const step = between(6, 13) * (1 + travelled / 260);
      heading += between(-0.24, 0.24) + (base - heading) * 0.18;
      point = [point[0] + Math.cos(heading) * step, point[1] + Math.sin(heading) * step];
      points.push(point);
      travelled += step;
    }
    rays.push({ points, length });
    // Thick near the hit, thin at the end: the ray is drawn in three parts.
    const third = Math.ceil(points.length / 3);
    [1.9, 1.3, 0.8].forEach((thickness, part) => {
      const piece = points.slice(part * third, (part + 1) * third + 1);
      if (piece.length > 1) lines.push({ points: piece, width: thickness, delay: 20 + part * 70 });
    });
    // Some rays split in two.
    if (random() < 0.55 && points.length > 6) {
      const from = Math.floor(points.length * between(0.3, 0.7));
      let branchHeading = heading + (random() < 0.5 ? -1 : 1) * between(0.35, 0.75);
      let branchPoint = points[from];
      const branch: Point[] = [branchPoint];
      const steps = Math.max(3, Math.floor((points.length - from) * between(0.25, 0.5)));
      for (let step = 0; step < steps; step++) {
        branchHeading += between(-0.25, 0.25);
        const size = between(6, 12);
        branchPoint = [
          branchPoint[0] + Math.cos(branchHeading) * size,
          branchPoint[1] + Math.sin(branchHeading) * size,
        ];
        branch.push(branchPoint);
      }
      lines.push({ points: branch, width: 0.7, delay: 160 });
    }
  }

  // The rings: cracks running around the hit, joining neighbouring rays.
  const radii = [core * between(2.2, 3), between(80, 120), between(160, 230), between(280, 380)];
  radii.forEach((radius, ring) => {
    for (let i = 0; i < count; i++) {
      const a = rays[i];
      const b = rays[(i + 1) % count];
      if (a.length < radius || b.length < radius || random() > 0.72 - ring * 0.12) continue;
      const start = at(a.points, impact, radius);
      const end = at(b.points, impact, radius);
      const from = Math.atan2(start[1] - impact[1], start[0] - impact[0]);
      let to = Math.atan2(end[1] - impact[1], end[0] - impact[0]);
      if (to < from) to += Math.PI * 2;
      const points: Point[] = [start];
      const steps = 3 + Math.floor(random() * 3);
      for (let step = 1; step < steps; step++) {
        const angle = from + ((to - from) * step) / steps;
        const r = radius * between(0.93, 1.07);
        points.push([impact[0] + Math.cos(angle) * r, impact[1] + Math.sin(angle) * r]);
      }
      points.push(end);
      lines.push({ points, width: ring === 0 ? 1.2 : 0.8, delay: 90 + radius * 0.5 });
    }
  });

  // The crushed spot: small facets around the hit, each catching the light differently.
  const spokes = 8 + Math.floor(random() * 4);
  const inner: Point[] = [];
  const outer: Point[] = [];
  for (let i = 0; i < spokes; i++) {
    const angle = (i / spokes) * Math.PI * 2 + between(-0.2, 0.2);
    inner.push([
      impact[0] + Math.cos(angle) * core * between(0.35, 0.55),
      impact[1] + Math.sin(angle) * core * between(0.35, 0.55),
    ]);
    outer.push([
      impact[0] + Math.cos(angle) * core * between(0.9, 1.35),
      impact[1] + Math.sin(angle) * core * between(0.9, 1.35),
    ]);
  }
  for (let i = 0; i < spokes; i++) {
    const next = (i + 1) % spokes;
    shards.push({ points: [impact, inner[i], inner[next]], light: between(0.15, 0.55) });
    shards.push({
      points: [inner[i], outer[i], outer[next], inner[next]],
      light: between(-0.3, 0.4),
    });
    lines.push({ points: [inner[i], outer[i]], width: 1, delay: 0 });
    lines.push({ points: [outer[i], outer[next]], width: 0.9, delay: 0 });
  }

  // Bigger facets between the rays and the first two rings: a few lit, a few shaded.
  for (let i = 0; i < count; i++) {
    const a = rays[i];
    const b = rays[(i + 1) % count];
    for (let ring = 0; ring < 2; ring++) {
      if (random() > 0.45) continue;
      const near = ring === 0 ? core : radii[ring - 1];
      const far = radii[ring];
      if (a.length < far || b.length < far) continue;
      shards.push({
        points: [
          at(a.points, impact, near),
          at(a.points, impact, far),
          at(b.points, impact, far),
          at(b.points, impact, near),
        ],
        light: between(-0.12, 0.12),
      });
    }
  }
  return { impact, lines, shards };
}

// SVG path of a crack.
export const pathOf = (points: Point[]) =>
  "M" + points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L");

// The broken glass over the whole screen. still: drawn at once, without the spreading.
export function BrokenGlass({
  seed,
  width,
  height,
  still = false,
}: {
  seed: number;
  width: number;
  height: number;
  still?: boolean;
}) {
  const crack = crackGeometry(seed, width, height);
  return (
    <svg
      className="glass"
      data-still={still}
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      aria-hidden="true"
    >
      <defs>
        {/* A soft white haze where the glass was crushed. */}
        <radialGradient id={`haze-${seed}`}>
          <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={crack.impact[0]} cy={crack.impact[1]} r="70" fill={`url(#haze-${seed})`} />
      {crack.shards.map((shard, i) => (
        <polygon
          key={`s${i}`}
          className="shard"
          points={shard.points.map((point) => point.join(",")).join(" ")}
          fill={shard.light >= 0 ? "#fff" : "#000"}
          fillOpacity={Math.abs(shard.light)}
        />
      ))}
      {crack.lines.map((line, i) => (
        <g key={`l${i}`} style={{ animationDelay: `${line.delay}ms` }}>
          {/* The dark edge sits a little lower, the bright edge on top. */}
          <path
            className="crack-dark"
            d={pathOf(line.points)}
            pathLength={1}
            strokeWidth={line.width + 1.2}
            transform="translate(0.7 0.9)"
          />
          <path
            className="crack-light"
            d={pathOf(line.points)}
            pathLength={1}
            strokeWidth={line.width}
          />
        </g>
      ))}
    </svg>
  );
}
