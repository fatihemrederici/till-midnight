// Texts of the first-game tutorial and the low meter hint.
import type { Language } from "../game/types";

// A meter as the player sees it: its emoji and its name in the current language.
export type MeterName = { emoji: string; label: string };

type Line = Record<Language, string>;

export const TUTORIAL = {
  next: { en: "Next", tr: "İleri", pl: "Dalej" } satisfies Line,
  skip: { en: "Skip", tr: "Geç", pl: "Pomiń" } satisfies Line,
  start: { en: "Start", tr: "Başla", pl: "Zaczynamy" } satisfies Line,
  howToPlay: {
    en: "How to play",
    tr: "Nasıl oynanır?",
    pl: "Jak grać?",
  } satisfies Line,
  clock: {
    en: "Stay alive until midnight. Every card is one moment of the day.",
    tr: "Gece yarısına kadar hayatta kal. Her kart günün bir anı.",
    pl: "Przeżyj do północy. Każda karta to jedna chwila dnia.",
  } satisfies Line,
  swipe: {
    en: "Swipe the card left or right to choose.",
    tr: "Seçmek için kartı sola ya da sağa kaydır.",
    pl: "Przesuń kartę w lewo lub w prawo, żeby wybrać.",
  } satisfies Line,
  keys: {
    en: " You can also use the arrow keys.",
    tr: " Ok tuşlarını da kullanabilirsin.",
    pl: " Możesz też użyć strzałek.",
  } satisfies Line,
  traps: {
    en: "Some choices quietly set a trap. Hours later, at a harmless moment, it kills you. When you die, you will see exactly why.",
    tr: "Bazı seçimler sessizce bir tuzak kurar. Saatler sonra, masum görünen bir anda seni öldürür. Öldüğünde nedenini tam olarak göreceksin.",
    pl: "Niektóre wybory po cichu zastawiają pułapkę. Godziny później, w niewinnej chwili, zabija cię. Gdy zginiesz, zobaczysz dokładnie dlaczego.",
  } satisfies Line,
};

// "Most choices cost 🧠 Mind or ❤️ Body..." with the chapter's own meter names.
export function metersText(language: Language, mind: MeterName, body: MeterName): string {
  const a = `${mind.emoji} ${mind.label}`;
  const b = `${body.emoji} ${body.label}`;
  return {
    en: `Most choices cost ${a} or ${b}. If one reaches zero, you die. Rest, food and calm choices fill them up again.`,
    tr: `Çoğu seçim ${a} ya da ${b} götürür. Biri sıfıra inerse ölürsün. Dinlenmek, yemek ve sakin seçimler onları geri doldurur.`,
    pl: `Większość wyborów kosztuje ${a} albo ${b}. Gdy któreś spadnie do zera, giniesz. Odpoczynek, jedzenie i spokojne wybory je uzupełniają.`,
  }[language];
}

// Shown once, the first time a meter drops to 1.
export function lowMeterText(language: Language, meter: MeterName): string {
  const name = `${meter.emoji} ${meter.label}`;
  return {
    en: `${name}: almost gone. One more drop and you die.`,
    tr: `${name}: neredeyse bitti. Bir düşüş daha olursa ölürsün.`,
    pl: `${name}: prawie zero. Jeszcze jeden spadek i giniesz.`,
  }[language];
}
