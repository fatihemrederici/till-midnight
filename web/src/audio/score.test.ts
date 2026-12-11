import { describe, expect, it } from "vitest";
import { ambienceFor, musicFor } from "./score";
import { ambienceChoices, startsFromBeginning } from "./chapterAmbience";

describe("background score", () => {
  // Music must be day until home, evening at home, and night after 22:00.
  it("picks music by place and time", () => {
    expect(musicFor("08:14", "street")).toBe("day");
    expect(musicFor("14:00", "work")).toBe("day");
    expect(musicFor("12:30", "home")).toBe("evening");
    expect(musicFor("21:00", "home")).toBe("evening");
    expect(musicFor("22:00", "home")).toBe("night");
    expect(musicFor("23:55", "home")).toBe("night");
  });

  // Ambience must change with the place, day and night.
  it("picks ambience by place", () => {
    expect(ambienceFor("street")).toBe("street");
    expect(ambienceFor("work")).toBe("work");
    expect(ambienceFor("home")).toBe("home");
  });
});

describe("chapter ambience", () => {
  it("tries the card's own sound, then the chapter's place, then the shared place", () => {
    expect(ambienceChoices("last-flight", "alarm", "home")).toEqual([
      "last-flight/fire",
      "last-flight/hotel",
      "home",
    ]);
    expect(ambienceChoices("last-flight", "charger", "home")).toEqual([
      "last-flight/hotel",
      "home",
    ]);
    expect(ambienceChoices("first-day", "bus", "street")).toEqual(["street"]);
    expect(ambienceChoices("new-years-eve", "wake", "home")).toEqual(["home"]);
    expect(ambienceChoices("new-years-eve", "alarm", "home")).toEqual([
      "new-years-eve/smoke-alarm",
      "home",
    ]);
  });
});

describe("moment ambience", () => {
  it("starts the plane outside the high room's window from the beginning", () => {
    expect(startsFromBeginning("last-flight/room-planes")).toBe(true);
    expect(startsFromBeginning("last-flight/hotel")).toBe(false);
  });
});
