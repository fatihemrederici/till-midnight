import { FEEDBACK_URL } from "../data/links";
import type { Language } from "../game/types";
import { UI } from "../i18n/ui";

// A small link to the feedback form, opened in a new tab. Hidden until the form exists.
export function FeedbackLink({ language }: { language: Language }) {
  if (!FEEDBACK_URL) return null;
  return (
    <a className="link" href={FEEDBACK_URL} target="_blank" rel="noopener noreferrer">
      {UI.feedback[language]}
    </a>
  );
}
