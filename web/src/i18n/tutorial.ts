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
  back: { en: "Back", tr: "Geri", pl: "Wstecz" } satisfies Line,
  gotIt: { en: "Got it", tr: "Anladım", pl: "Jasne" } satisfies Line,
  close: { en: "Close", tr: "Kapat", pl: "Zamknij" } satisfies Line,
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

// The meter names on the title screen, where no chapter is loaded yet.
export const DEFAULT_METERS: Record<Language, [MeterName, MeterName]> = {
  en: [
    { emoji: "🧠", label: "Mind" },
    { emoji: "❤️", label: "Body" },
  ],
  tr: [
    { emoji: "🧠", label: "Akıl" },
    { emoji: "❤️", label: "Sağlık" },
  ],
  pl: [
    { emoji: "🧠", label: "Rozum" },
    { emoji: "❤️", label: "Zdrowie" },
  ],
};

// A real death chain from The Countdown, to show how a trap works.
export const EXAMPLE_CHAIN: Record<Language, { steps: [string, string][]; death: string }> = {
  en: {
    steps: [
      ["08:05", "You let Leo use the old cord from the basement"],
      ["19:00", "You let him take the battery out of the smoke alarm"],
    ],
    death: "20:30 · Taco Night",
  },
  tr: {
    steps: [
      ["08:05", "Leo’nun bodrumdan bulduğu eski kabloyu kullanmasına izin verdin"],
      ["19:00", "Duman dedektörünün pilini çıkarmasına izin verdin"],
    ],
    death: "20:30 · Taco Gecesi",
  },
  pl: {
    steps: [
      ["08:05", "Pozwoliłeś Leo użyć starego przedłużacza z piwnicy"],
      ["19:00", "Pozwoliłeś mu wyjąć baterię z czujnika dymu"],
    ],
    death: "20:30 · Wieczór tacos",
  },
};
