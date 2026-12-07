import { describe, expect, it } from "vitest";
import { cardTransform } from "./useSwipe";

const still = { dx: 0, dy: 0, held: false, leaving: null } as const;

describe("card transform", () => {
  it("rests flat in the middle", () => {
    expect(cardTransform(still, 400)).toBe("translate3d(0px, 0px, 0) rotate(0deg) scale(1)");
  });

  it("is lifted off the screen while held", () => {
    expect(cardTransform({ ...still, held: true }, 400)).toContain("scale(0.95)");
  });

  it("leans towards the side it is dragged to", () => {
    expect(cardTransform({ ...still, dx: 120 }, 400)).toContain("rotate(2deg)");
    expect(cardTransform({ ...still, dx: -120 }, 400)).toContain("rotate(-2deg)");
  });

  it("never leans more than 4 degrees", () => {
    expect(cardTransform({ ...still, dx: 1000 }, 400)).toContain("rotate(4deg)");
  });

  it("slides off past the edge of the screen", () => {
    expect(cardTransform({ ...still, leaving: "left" }, 400)).toContain("translate3d(-460px");
  });
});
