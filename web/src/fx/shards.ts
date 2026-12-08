// How a screen breaks into pieces, as plain numbers: no drawing here, so it can be tested.
//
// Real glass breaks around the point that was hit: tiny pieces at the hit, then long wedges
// running outwards. The pieces are Voronoi cells of points laid out on bent rays from the hit:
// the borders between rays become the long cracks, the borders along a ray become the rings.

export type Point = [number, number];

// A small random number generator, so a seed always gives the same pieces.
export function seeded(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

// Keeps the part of a polygon on the near side of the line n·p = c.
function clip(polygon: Point[], nx: number, ny: number, c: number): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
    const da = a[0] * nx + a[1] * ny - c;
    const db = b[0] * nx + b[1] * ny - c;
    if (da <= 0) out.push(a);
    if (da <= 0 !== db <= 0) {
      const t = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}

// The pieces of a screen width units wide and height units high, centred on 0,0.
// impact: where it was hit, in the same units.
export function breakScreen(width: number, height: number, impact: Point, seed: number): Point[][] {
  const random = seeded(seed);
  const spokes = 13;
  const rays = Array.from(
    { length: spokes },
    (_, j) => (j / spokes) * Math.PI * 2 + (random() - 0.5) * 0.4,
  );
  const scale = Math.max(width, height);
  const radii = [0.022, 0.055, 0.11, 0.2, 0.36, 0.62, 1.0, 1.55].map((r) => r * scale);
  const sites: Point[] = [];
  radii.forEach((r, ring) => {
    rays.forEach((base) => {
      // Near the hit every ray has a piece; further out some merge into longer ones.
      if (ring > 3 && random() < 0.3) return;
      const angle = base + (random() - 0.5) * 0.16 + ring * 0.03;
      const radius = r * (0.8 + random() * 0.4);
      sites.push([impact[0] + Math.cos(angle) * radius, impact[1] + Math.sin(angle) * radius]);
    });
  });
  const margin = 0.05 * scale;
  const near = sites.filter(
    ([x, y]) => Math.abs(x) < width / 2 + margin && Math.abs(y) < height / 2 + margin,
  );
  const screen: Point[] = [
    [-width / 2, -height / 2],
    [width / 2, -height / 2],
    [width / 2, height / 2],
    [-width / 2, height / 2],
  ];
  return near
    .map((site) => {
      let cell = screen;
      for (const other of near) {
        if (other === site || cell.length < 3) continue;
        const nx = other[0] - site[0];
        const ny = other[1] - site[1];
        const c = (other[0] ** 2 + other[1] ** 2 - site[0] ** 2 - site[1] ** 2) / 2;
        cell = clip(cell, nx, ny, c);
      }
      return cell;
    })
    .filter((cell) => cell.length >= 3);
}

// The area of a polygon.
export function area(polygon: Point[]): number {
  let sum = 0;
  for (let i = 0; i < polygon.length; i++) {
    const [x1, y1] = polygon[i];
    const [x2, y2] = polygon[(i + 1) % polygon.length];
    sum += x1 * y2 - x2 * y1;
  }
  return Math.abs(sum) / 2;
}
