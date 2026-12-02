import { describe, expect, it } from "vitest";
import { cardTransform } from "./useSwipe";

const still = { dx: 0, dy: 0, top: true, held: false, leaving: null } as const;

describe("card transform", () => {
  it("rests flat in the middle", () => {
    expect(cardTransform(still, 400)).toBe(
      "translate3d(0px, 0px, 0) rotate(0deg) rotateY(0deg) rotateX(0deg) scale(1)",
    );
  });

  it("lifts a little while held", () => {
    expect(cardTransform({ ...still, held: true }, 400)).toContain("scale(1.03)");
  });

  it("swings the other way when held by the bottom", () => {
    const top = cardTransform({ ...still, dx: 80 }, 400);
    const bottom = cardTransform({ ...still, dx: 80, top: false }, 400);
    expect(top).toContain("rotate(5deg)");
    expect(bottom).toContain("rotate(-5deg)");
  });

  it("never turns more than 22 degrees in 3D", () => {
    expect(cardTransform({ ...still, dx: 1000 }, 400)).toContain("rotateY(22deg)");
  });

  it("flies off past the edge of the screen", () => {
    expect(cardTransform({ ...still, leaving: "left" }, 400)).toContain("translate3d(-600px");
  });
});
