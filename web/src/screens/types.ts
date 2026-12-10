import type { Language, Story } from "../game/types";

// What most screens take in common.
export type ScreenProps = {
  story: Story;
  language: Language;
  onLanguage: (language: Language) => void;
};
