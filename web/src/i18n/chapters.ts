// Title screen details for each chapter: the photo on its case file and a one-line hook.
import type { Text } from "../game/types";

export type ChapterCover = { image: string; blurb: Text };

export const CHAPTER_COVERS: Record<string, ChapterCover> = {
  "first-day": {
    image: "bus.jpg",
    blurb: {
      en: "Your first day at a new job. The bus to work falls off a bridge.",
      tr: "Yeni işinde ilk gün. İşe giden otobüs köprüden düşüyor.",
      pl: "Pierwszy dzień w nowej pracy. Autobus do pracy spada z mostu.",
    },
  },
  "last-flight": {
    image: "window.jpg",
    blurb: {
      en: "Your plane burns on the runway. Now you are stuck at the airport hotel.",
      tr: "Uçağın pistte yanıyor. Şimdi havalimanı otelinde mahsursun.",
      pl: "Twój samolot płonie na pasie. Utknąłeś w hotelu przy lotnisku.",
    },
  },
  "new-years-eve": {
    image: "square-night.jpg",
    blurb: {
      en: "New Year's Eve. The fireworks rack in the square stands on ice.",
      tr: "Yılbaşı gecesi. Meydandaki havai fişek rampası buzun üstünde duruyor.",
      pl: "Sylwester. Rampa z fajerwerkami na rynku stoi na lodzie.",
    },
  },
};

// Where the game serves a chapter's photos, with or without the server.
export const coverUrl = (chapterId: string, image: string) =>
  `/stories/${chapterId}/images/${image}`;

// Who you are and how the vision comes, shown on black before the vision, one line at a time.
// Players who did not understand the opening asked exactly these two things.
export const CHAPTER_INTROS: Record<string, Text[]> = {
  "first-day": [
    {
      en: "08:10. Your first day at a new job.",
      tr: "Sabah 08:10. Yeni işindeki ilk günün.",
      pl: "8:10. Pierwszy dzień w nowej pracy.",
    },
    {
      en: "Waiting at the bus stop, your eyes close for a moment.",
      tr: "Otobüs durağında beklerken gözlerin bir anlığına kapanıyor.",
      pl: "Czekając na przystanku, na chwilę zamykasz oczy.",
    },
    {
      en: "And you see how you will die today.",
      tr: "Ve bugün nasıl öleceğini görüyorsun.",
      pl: "I widzisz, jak dziś zginiesz.",
    },
  ],
  "last-flight": [
    {
      en: "07:30. Tomorrow is the most important job interview of your life.",
      tr: "Sabah 07:30. Yarın hayatının en önemli iş görüşmesi var.",
      pl: "7:30. Jutro najważniejsza rozmowa o pracę w twoim życiu.",
    },
    {
      en: "The plane is about to take off. In seat 14C, your eyes close for a moment.",
      tr: "Uçak kalkmak üzere. Koltuk 14C’de gözlerin bir anlığına kapanıyor.",
      pl: "Samolot zaraz wystartuje. Na miejscu 14C na chwilę zamykasz oczy.",
    },
    {
      en: "And you see how you will die today.",
      tr: "Ve bugün nasıl öleceğini görüyorsun.",
      pl: "I widzisz, jak dziś zginiesz.",
    },
  ],
  "new-years-eve": [
    {
      en: "31 December. Your last shift of the year. At midnight, the square with Leo and Maya.",
      tr: "31 Aralık. Yılın son vardiyası. Gece yarısı Leo ve Maya’yla meydanda olacaksınız.",
      pl: "31 grudnia. Ostatnia zmiana w roku. O północy rynek z Leo i Mayą.",
    },
    {
      en: "Just before the alarm goes off, you have a dream.",
      tr: "Alarm çalmadan hemen önce bir rüya görüyorsun.",
      pl: "Tuż przed budzikiem masz sen.",
    },
    {
      en: "And you see what will happen tonight.",
      tr: "Ve bu gece olacakları görüyorsun.",
      pl: "I widzisz, co stanie się tej nocy.",
    },
  ],
};
