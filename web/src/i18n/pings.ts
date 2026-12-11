// Notifications that slide in from the top of the screen during a chapter, like the phone's own:
// messages, calls, news alerts and the battery. Some are only colour, some quietly point at a trap.
import type { Condition, Text } from "../game/types";

// What kind of notification it is: decides the icon, the sound and how long it stays.
export type PingKind = "message" | "call" | "missed" | "news" | "battery";

export type Ping = {
  // The card that brings it.
  card: string;
  // Shown only if these flags hold, like a card's own "when".
  when?: Condition;
  kind: PingKind;
  // Who sent it, or the app's name.
  from: Text;
  // The message. A call has none.
  text?: Text;
  // It warned about a trap: the death screen shows it next to the choice that set the trap.
  warns?: boolean;
};

// Notifications of each chapter, by chapter id.
export const PINGS: Record<string, Ping[]> = {
  "first-day": [
    {
      card: "sirens",
      kind: "news",
      from: { en: "Breaking news", tr: "Son dakika", pl: "Pilne" },
      text: {
        en: "City bus falls from the bridge in the morning rush. Rescue teams on site.",
        tr: "Sabah saatlerinde bir belediye otobüsü köprüden düşerek nehre uçtu. Ekiplerin kurtarma çalışmaları sürüyor.",
        pl: "Autobus miejski spadł z mostu w porannym szczycie. Na miejscu są ratownicy.",
      },
    },
    {
      card: "cafe",
      warns: true,
      when: { noKeys: true },
      kind: "message",
      from: { en: "Unknown number", tr: "Bilinmeyen numara", pl: "Nieznany numer" },
      text: {
        en: "hi, you dropped your keys at the crossing. I tried to run after you",
        tr: "Merhaba, anahtarlarınızı karşı kaldırımda düşürdünüz. Arkadan seslendim ama yetişemedim.",
        pl: "hej, na przejściu wypadły ci klucze. próbowałem cię dogonić",
      },
    },
    {
      card: "office",
      when: { emily: true },
      kind: "message",
      from: { en: "Emily", tr: "Emily", pl: "Emily" },
      text: {
        en: "still shaking. text me if anything weird happens today ok?",
        tr: "Ben hala kendime gelemedim. Bugün garip bir şey olursa bana yazar mısın?",
        pl: "dalej się trzęsę. napisz, jak coś dziwnego się dziś stanie, ok?",
      },
    },
    {
      card: "railing-first",
      warns: true,
      kind: "message",
      from: { en: "Building manager", tr: "Apartman yönetimi", pl: "Administracja" },
      text: {
        en: "Reminder: balcony railings will be repaired in January. Please don't lean on them.",
        tr: "Hatırlatma: Balkon korkuluklarının tamiri ocak ayında yapılacaktır. Lütfen korkuluklara yaslanmayınız.",
        pl: "Przypominamy: balustrady balkonów naprawimy w styczniu. Prosimy się o nie nie opierać.",
      },
    },
    {
      card: "railing-late",
      warns: true,
      kind: "message",
      from: { en: "Building manager", tr: "Apartman yönetimi", pl: "Administracja" },
      text: {
        en: "Reminder: balcony railings will be repaired in January. Please don't lean on them.",
        tr: "Hatırlatma: Balkon korkuluklarının tamiri ocak ayında yapılacaktır. Lütfen korkuluklara yaslanmayınız.",
        pl: "Przypominamy: balustrady balkonów naprawimy w styczniu. Prosimy się o nie nie opierać.",
      },
    },
    {
      card: "food",
      kind: "missed",
      from: { en: "Mum", tr: "Annem", pl: "Mama" },
    },
    {
      card: "lock-up",
      warns: true,
      kind: "news",
      from: { en: "Weather", tr: "Hava durumu", pl: "Pogoda" },
      text: {
        en: "Storm warning: strong winds from 22:00. Secure loose objects near open windows.",
        tr: "Bu akşam saat 22.00'den itibaren kuvvetli rüzgar ve fırtına bekleniyor. Açık pencerelerin yakınındaki eşyaları sabitleyin.",
        pl: "Ostrzeżenie: silny wiatr od 22:00. Zabezpiecz rzeczy przy otwartych oknach.",
      },
    },
    {
      card: "news-list",
      warns: true,
      when: { pill: true },
      kind: "message",
      from: { en: "City Pharmacy", tr: "Şehir Eczanesi", pl: "Apteka Miejska" },
      text: {
        en: "Your medication: do not combine with alcohol. Get well soon!",
        tr: "İlacınız hazır. Hatırlatma: Alkolle birlikte kullanmayınız. Geçmiş olsun.",
        pl: "Twój lek: nie łącz z alkoholem. Wracaj do zdrowia!",
      },
    },
    {
      card: "door",
      kind: "call",
      from: { en: "Unknown number", tr: "Bilinmeyen numara", pl: "Nieznany numer" },
    },
  ],
  "last-flight": [
    {
      card: "window",
      kind: "news",
      from: { en: "Breaking news", tr: "Son dakika", pl: "Pilne" },
      text: {
        en: "Flight TM 214 on fire at the end of the runway. Airport closed.",
        tr: "TM 214 seferi pistin sonunda alev aldı. Havalimanı kapatıldı.",
        pl: "Lot TM 214 płonie na końcu pasa. Lotnisko zamknięte.",
      },
    },
    {
      card: "escalator",
      warns: true,
      kind: "news",
      from: { en: "Airport", tr: "Havalimanı", pl: "Lotnisko" },
      text: {
        en: "Please stay calm. Escalators are overcrowded, use the stairs where possible.",
        tr: "Lütfen sakin olun. Yürüyen merdivenler çok kalabalık, mümkünse merdiveni kullanın.",
        pl: "Prosimy o spokój. Ruchome schody są przepełnione, korzystaj ze zwykłych schodów.",
      },
    },
    {
      card: "cafe",
      when: { warned: true },
      kind: "message",
      from: { en: "Daniel (14B)", tr: "Daniel (14B)", pl: "Daniel (14B)" },
      text: {
        en: "you were right. HOW did you know???",
        tr: "haklıymışsın. NASIL bildin???",
        pl: "to się naprawdę stało. JAK TO MOŻLIWE???",
      },
    },
    {
      card: "reception",
      kind: "missed",
      from: { en: "Sister (14)", tr: "Kardeşim (14)", pl: "Siostra (14)" },
    },
    {
      card: "charger",
      kind: "message",
      from: { en: "Ms Lang", tr: "Bayan Lang", pl: "Pani Lang" },
      text: {
        en: "See you at 21:00! Please make sure your laptop is charged 🙂",
        tr: "21:00'de görüşürüz! Lütfen bilgisayarınızın şarjlı olduğundan emin olun 🙂",
        pl: "Do zobaczenia o 21:00! Prosimy, żeby laptop był naładowany 🙂",
      },
    },
    {
      card: "spa",
      warns: true,
      kind: "message",
      from: { en: "Airport Hotel", tr: "Havalimanı Oteli", pl: "Hotel Lotniskowy" },
      text: {
        en: "Dear guest, boiler maintenance tonight. You may notice a smell. Thank you for your patience.",
        tr: "Sayın misafirimiz, bu gece kazan bakımı var. Hafif bir koku olabilir. Anlayışınız için teşekkürler.",
        pl: "Szanowny gościu, dziś w nocy serwis kotła. Możliwy zapach. Dziękujemy za cierpliwość.",
      },
    },
    {
      card: "dinner",
      when: { lied: true },
      kind: "missed",
      from: { en: "Inspector Novak", tr: "Komiser Novak", pl: "Inspektor Novak" },
    },
    {
      card: "bath",
      kind: "battery",
      from: { en: "Battery", tr: "Pil", pl: "Bateria" },
      text: {
        en: "8% battery left. Connect to a charger.",
        tr: "%8 pil kaldı. Şarja takın.",
        pl: "Zostało 8% baterii. Podłącz ładowarkę.",
      },
    },
    {
      card: "sleep",
      when: { called: true },
      kind: "message",
      from: { en: "Sister", tr: "Kardeşim", pl: "Siostra" },
      text: {
        en: "sleep well. please take the train tomorrow ❤️",
        tr: "iyi uykular. yarın lütfen trenle gel ❤️",
        pl: "śpij dobrze. jutro proszę, wróć pociągiem ❤️",
      },
    },
  ],
  "new-years-eve": [
    {
      card: "boots",
      kind: "message",
      from: { en: "Maya", tr: "Maya", pl: "Maya" },
      text: {
        en: "SQUARE AT MIDNIGHT 🎆🎆 don't be late this year",
        tr: "GECE YARISI MEYDANDA 🎆🎆 bu sene geç kalma",
        pl: "O PÓŁNOCY NA RYNKU 🎆🎆 w tym roku się nie spóźnij",
      },
    },
    {
      card: "salt",
      warns: true,
      kind: "news",
      from: { en: "Weather", tr: "Hava durumu", pl: "Pogoda" },
      text: {
        en: "−12°C tonight. Black ice on roads, stairs and squares. Walk carefully.",
        tr: "Bu gece −12°C. Yollarda, merdivenlerde ve meydanlarda gizli buzlanma. Dikkatli yürüyün.",
        pl: "Dziś w nocy −12°C. Gołoledź na drogach, schodach i placach. Uważaj.",
      },
    },
    {
      card: "ice-bags",
      warns: true,
      when: { ninaGone: true },
      kind: "message",
      from: { en: "Nina", tr: "Nina", pl: "Nina" },
      text: {
        en: "thank you!!! remember the handle is broken, keep the crate in the door 🙏",
        tr: "teşekkürler!!! kolu bozuk unutma, kasa kapıda kalsın 🙏",
        pl: "dziękuję!!! pamiętaj, klamka jest zepsuta, zostaw skrzynkę w drzwiach 🙏",
      },
    },
    {
      card: "square-day",
      kind: "news",
      from: { en: "City news", tr: "Şehir haberleri", pl: "Wiadomości miejskie" },
      text: {
        en: "Fireworks rack goes up on the Old Town square. The show starts at midnight.",
        tr: "Eski şehir meydanına havai fişek rampası kuruluyor. Gösteri gece yarısı başlıyor.",
        pl: "Na Rynku Starego Miasta stawiają wyrzutnię fajerwerków. Pokaz o północy.",
      },
    },
    {
      card: "rest",
      kind: "call",
      from: { en: "Mum", tr: "Annem", pl: "Mama" },
    },
    {
      card: "dinner",
      when: { dog: true },
      warns: true,
      kind: "message",
      from: { en: "Mrs Moss", tr: "Bayan Moss", pl: "Pani Moss" },
      text: {
        en: "Biscuit's lead is on the hook. Hold it tight, he pulls when he's scared! 🐶",
        tr: "Biscuit'in tasması askıda. Sıkı tutun, korkunca çekiyor! 🐶",
        pl: "Smycz Biscuita wisi na haczyku. Trzymaj mocno, ciągnie, kiedy się boi! 🐶",
      },
    },
    {
      card: "candles",
      warns: true,
      kind: "news",
      from: { en: "Fire service", tr: "İtfaiye", pl: "Straż pożarna" },
      text: {
        en: "Most New Year's Eve house fires start with candles near curtains.",
        tr: "Yılbaşı gecesi ev yangınlarının çoğu perdeye yakın mumlarla başlıyor.",
        pl: "Większość sylwestrowych pożarów zaczyna się od świec przy zasłonach.",
      },
    },
    {
      card: "lanterns",
      warns: true,
      when: { balconyRockets: true },
      kind: "message",
      from: { en: "Leo", tr: "Leo", pl: "Leo" },
      text: {
        en: "the rockets are fine on the balcony right? 😅",
        tr: "roketler balkonda sorun olmaz di mi? 😅",
        pl: "rakiety mogą zostać na balkonie, nie? 😅",
      },
    },
    {
      card: "square-night",
      warns: true,
      kind: "news",
      from: { en: "City police", tr: "Emniyet", pl: "Policja" },
      text: {
        en: "Old Town square: please keep away from the fireworks rack.",
        tr: "Eski şehir meydanı: Lütfen havai fişek rampasından uzak durun.",
        pl: "Rynek: prosimy trzymać się z dala od wyrzutni fajerwerków.",
      },
    },
  ],
};
