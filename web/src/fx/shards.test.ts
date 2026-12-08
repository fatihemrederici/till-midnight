// The broken screen: the pieces cover the whole screen exactly once, and a seed is repeatable.
import { describe, expect, it } from "vitest";
import { area, breakScreen } from "./shards";

describe("breaking the screen", () => {
  it.each([
    ["a phone", 1, 2.16],
    ["a computer", 1, 0.62],
  ])("covers all of %s with pieces", (_, width, height) => {
    const pieces = breakScreen(width, height, [0.05, 0.2 * height], 42);
    const covered = pieces.reduce((sum, piece) => sum + area(piece), 0);
    expect(pieces.length).toBeGreaterThan(40);
    expect(covered).toBeCloseTo(width * height, 6);
  });

  it("is small near the hit and large far from it", () => {
    const impact: [number, number] = [0, 0];
    const pieces = breakScreen(1, 2, impact, 7);
    const centre = (piece: [number, number][]) => [
      piece.reduce((s, p) => s + p[0], 0) / piece.length,
      piece.reduce((s, p) => s + p[1], 0) / piece.length,
    ];
    const near = pieces.filter((piece) => Math.hypot(...centre(piece)) < 0.1);
    const far = pieces.filter((piece) => Math.hypot(...centre(piece)) > 0.6);
    const mean = (list: typeof pieces) => list.reduce((s, p) => s + area(p), 0) / list.length;
    expect(mean(near)).toBeLessThan(mean(far) / 10);
  });

  it("breaks the same way for the same seed", () => {
    expect(breakScreen(1, 2, [0, 0], 5)).toEqual(breakScreen(1, 2, [0, 0], 5));
    expect(breakScreen(1, 2, [0, 0], 5)).not.toEqual(breakScreen(1, 2, [0, 0], 6));
  });
});
