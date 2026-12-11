// Turkish text is written without circumflex letters (hala, ruzgar, kagit), as people type it today.
import { describe, expect, it } from "vitest";

const CIRCUMFLEX = /[âîûÂÎÛ]/;

const FILES: Record<string, string> = {
  ...import.meta.glob("../../../stories/*/tr.json", {
    query: "?raw",
    import: "default",
    eager: true,
  }),
  ...import.meta.glob(["./*.ts", "!./*.test.ts"], {
    query: "?raw",
    import: "default",
    eager: true,
  }),
};

describe("Turkish text", () => {
  it("has no circumflex letters", () => {
    expect(Object.keys(FILES).length).toBeGreaterThan(5);
    const found = Object.keys(FILES).filter((path) => CIRCUMFLEX.test(FILES[path]));
    expect(found).toEqual([]);
  });
});
