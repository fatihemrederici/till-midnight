import { describe, expect, it } from "vitest";
import { timeToMidnight } from "./useTimeToMidnight";

describe("time to midnight", () => {
  it("counts the hours, minutes and seconds left today", () => {
    expect(timeToMidnight(new Date(2026, 11, 31, 17, 46, 18))).toBe("06:13:42");
  });

  it("starts a full day right after midnight", () => {
    expect(timeToMidnight(new Date(2026, 11, 31, 0, 0, 0))).toBe("24:00:00");
  });

  it("shows one second just before midnight", () => {
    expect(timeToMidnight(new Date(2026, 11, 31, 23, 59, 59))).toBe("00:00:01");
  });
});
