import { readValue, writeValue } from "./storage";

// Storage key.
const KEY = "effects";

// Are effects reduced?
export function isLowEffects(): boolean {
  return readValue(KEY) === "low";
}

// Applies the setting to the page: CSS reads data-effects on the html tag.
export function applyEffects(): void {
  document.documentElement.dataset.effects = isLowEffects() ? "low" : "full";
}

// Changes the setting and applies it.
export function setLowEffects(low: boolean): void {
  writeValue(KEY, low ? "low" : "full");
  applyEffects();
}
