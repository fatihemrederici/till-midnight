// Three things the vision left behind, shown when you wake up. They point at the day's most common
// traps without saying what to do, so a careful player has a fair chance from the first card.
import type { Text } from "../game/types";

export const CLUES: Record<string, Text[]> = {
  "first-day": [
    {
      en: "Music so loud you miss a horn",
      tr: "Kornayı bastıran son ses müzik",
      pl: "Muzyka tak głośna, że nie słychać klaksonu",
    },
    {
      en: "A torn note on a lift door",
      tr: "Asansör kapısında yırtık bir “Bakımda” kağıdı",
      pl: "Podarta kartka na drzwiach windy",
    },
    {
      en: "Wet shoes on marble stairs",
      tr: "Mermer merdivenlerdeki ıslak ayakkabı izleri",
      pl: "Mokre buty na marmurowych schodach",
    },
  ],
  "last-flight": [
    {
      en: "A shoelace dragging on the floor",
      tr: "Yerde sürüklenen bir ayakkabı bağcığı",
      pl: "Sznurowadło ciągnące się po podłodze",
    },
    {
      en: "A seatbelt that will not click",
      tr: "Bir türlü kapanmayan emniyet kemeri",
      pl: "Pas, który nie chce się zapiąć",
    },
    {
      en: "A warm room next to a boiler",
      tr: "Kazan dairesinin yanındaki sıcak oda",
      pl: "Ciepły pokój obok kotłowni",
    },
  ],
  "new-years-eve": [
    {
      en: "Front steps with no salt",
      tr: "Ön merdivenlerde henüz tuz dökülmemiş olması",
      pl: "Schody bez soli",
    },
    {
      en: "Bottles stacked too high",
      tr: "Şampanya şişelerinin tehlikeli biçimde üst üste dizilmesi",
      pl: "Butelki ułożone za wysoko",
    },
    {
      en: "A door that will not open from inside",
      tr: "İçeriden açılmayan bir kapı",
      pl: "Drzwi, których nie da się otworzyć od środka",
    },
  ],
};
