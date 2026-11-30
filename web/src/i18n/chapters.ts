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
export const coverUrl = (chapterId: string, image: string) => `/stories/${chapterId}/images/${image}`;
