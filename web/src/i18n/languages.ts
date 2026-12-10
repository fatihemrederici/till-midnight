import { readValue, writeValue } from "../data/storage";
import type { Language, Text } from "../game/types";

// Supported languages and their names in the picker.
export const LANGUAGES: { id: Language; label: string }[] = [
  { id: "en", label: "EN" },
  { id: "tr", label: "TR" },
  { id: "pl", label: "PL" },
];

// Is the value one of our languages?
function isLanguage(value: string | null): value is Language {
  // Look it up in the list.
  return LANGUAGES.some((language) => language.id === value);
}

// The language at start: the chosen one first, then the phone's, otherwise English.
export function initialLanguage(): Language {
  // The saved language.
  const saved = readValue("language");
  if (isLanguage(saved)) return saved;
  // The first two letters of the phone's language.
  const device = (navigator.language || "en").slice(0, 2);
  // Pick it if supported.
  return isLanguage(device) ? device : "en";
}

// Saves the chosen language.
export function saveLanguage(language: Language): void {
  // Write it to storage.
  writeValue("language", language);
}

// A text in the chosen language.
export function say(text: Text, language: Language): string {
  // Return the text.
  return text[language];
}
