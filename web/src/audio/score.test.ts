import { describe, expect, it } from "vitest";
import { ambienceFor, musicFor } from "./score";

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
