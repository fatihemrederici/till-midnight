import type { Text } from "../game/types";

// The game's name is a brand: it stays the same in every language.
export const GAME_TITLE = "Till Midnight";

// Every interface text outside the story.
export const UI = {
  feedback: {
    en: "Send feedback",
    tr: "Fikrini yaz",
    pl: "Wyślij opinię",
  },
  tagline: {
    en: "You saw how you die. Swipe to reach midnight. One small choice can kill you hours later.",
    tr: "Nasıl öleceğini gördün. Gece yarısına kadar dayan. Küçücük bir seçim saatler sonra seni öldürebilir.",
    pl: "Widzisz, jak umierasz. Przesuwaj karty, żeby dotrwać do północy. Jeden drobny wybór może zabić kilka godzin później.",
  },
  chapters: { en: "Chapters", tr: "Bölümler", pl: "Rozdziały" },
  untilMidnight: { en: "left until midnight", tr: "gece yarısına kaldı", pl: "do północy" },
  caseFile: { en: "Case", tr: "Dosya", pl: "Sprawa" },
  continue: { en: "Open your eyes", tr: "Gözlerini aç", pl: "Otwórz oczy" },
  timeLeft: { en: "Time left", tr: "Kalan süre", pl: "Pozostały czas" },
  closeCall: { en: "That was close.", tr: "Kıl payı.", pl: "O włos." },
  ifYouHad: {
    en: "If you had chosen “{choice}”…",
    tr: "“{choice}” deseydin…",
    pl: "Gdybyś wybrał „{choice}”…",
  },
  youWouldDie: {
    en: "…you would be dead now.",
    tr: "…şu an ölmüştün.",
    pl: "…już byś nie żył.",
  },
  notToday: { en: "Not today", tr: "Bugün değil", pl: "Nie dziś" },
  clues: { en: "What you remember", tr: "Aklında kalanlar", pl: "Co zapamiętałeś" },
  // On waking: what just happened and what to do now, for players who were lost after the vision.
  wakeGoal: {
    en: "You just saw what is coming. Stay alive until midnight. Every small choice today matters.",
    tr: "Az önce olacakları gördün. Gece yarısına kadar hayatta kal. Bugün yaptığın her küçük seçim önemli.",
    pl: "Właśnie zobaczyłeś, co nadchodzi. Przeżyj do północy. Dziś liczy się każdy drobny wybór.",
  },
  skip: { en: "Skip", tr: "Geç", pl: "Pomiń" },
  deaths: { en: "Your deaths", tr: "Ölümlerin", pl: "Twoje śmierci" },
  found: { en: "Found", tr: "Bulunan", pl: "Znalezione" },
  back: { en: "Back", tr: "Geri", pl: "Wstecz" },
  goal: { en: "Survive until 00:00", tr: "00:00'a kadar dayan", pl: "Przetrwaj do 00:00" },
  attempt: { en: "Try", tr: "Deneme", pl: "Próba" },
  report: { en: "Incident report", tr: "Olay tutanağı", pl: "Protokół zdarzenia" },
  timeOfDeath: { en: "Time of death", tr: "Ölüm saati", pl: "Godzina zgonu" },
  stamp: { en: "Deceased", tr: "Vefat", pl: "Zgon" },
  chain: { en: "How death found you", tr: "Ölüm seni böyle buldu", pl: "Tak znalazła cię śmierć" },
  rewind: { en: "Rewind time", tr: "Zamanı geri sar", pl: "Cofnij czas" },
  again: { en: "Play again", tr: "Yeniden oyna", pl: "Zagraj ponownie" },
  effectsFull: { en: "Effects: full", tr: "Efektler: tam", pl: "Efekty: pełne" },
  effectsLow: { en: "Effects: reduced", tr: "Efektler: az", pl: "Efekty: ograniczone" },
  volume: { en: "Volume", tr: "Ses düzeyi", pl: "Głośność" },
  menu: { en: "Main menu", tr: "Ana menü", pl: "Menu główne" },
  leaveRun: {
    en: "Leave this day? You go back to the main menu and this run is lost.",
    tr: "Bu günden çıkılsın mı? Ana menüye dönersin, bu oyun kaybolur.",
    pl: "Opuścić ten dzień? Wrócisz do menu, a ta rozgrywka przepadnie.",
  },
  keepPlaying: { en: "Keep playing", tr: "Oynamaya devam", pl: "Graj dalej" },
  language: { en: "Language", tr: "Dil", pl: "Język" },
  loading: { en: "Loading", tr: "Yükleniyor", pl: "Ładowanie" },
  error: {
    en: "Can't reach the game server. Start the database with docker compose up -d and the server with ./mvnw spring-boot:run, then reload this page.",
    tr: "Oyun sunucusuna ulaşılamıyor. Veritabanını docker compose up -d, sunucuyu ./mvnw spring-boot:run ile başlatıp bu sayfayı yenile.",
    pl: "Brak połączenia z serwerem gry. Uruchom bazę poleceniem docker compose up -d, a serwer poleceniem ./mvnw spring-boot:run, potem odśwież stronę.",
  },
  shareOfPlayers: {
    en: "{percent}% of runs end this way.",
    tr: "Böyle biten oyunlar: %{percent}",
    pl: "{percent}% gier kończy się w ten sposób.",
  },
} satisfies Record<string, Text>;

// Words on the phone notifications.
export const PHONE = {
  now: { en: "now", tr: "şimdi", pl: "teraz" },
  calling: { en: "Incoming call…", tr: "Gelen arama…", pl: "Połączenie przychodzące…" },
  missed: { en: "Missed call", tr: "Cevapsız arama", pl: "Nieodebrane połączenie" },
  ended: {
    en: "Only static. Call ended.",
    tr: "Sadece cızırtı. Arama bitti.",
    pl: "Same trzaski. Rozmowa zakończona.",
  },
  accept: { en: "Answer", tr: "Cevapla", pl: "Odbierz" },
  decline: { en: "Decline", tr: "Reddet", pl: "Odrzuć" },
} satisfies Record<string, Text>;

// Words on the death screen and on the picture a player shares.
export const DEATH = {
  rewindTo: { en: "Rewind to {time}", tr: "Geri dön: {time}", pl: "Cofnij do {time}" },
  startOver: { en: "Start the day over", tr: "Güne baştan başla", pl: "Zacznij dzień od nowa" },
  share: { en: "Share your death", tr: "Ölümünü paylaş", pl: "Udostępnij swoją śmierć" },
  shared: {
    en: "Picture saved and link copied.",
    tr: "Görsel kaydedildi, link kopyalandı.",
    pl: "Obraz zapisany, link skopiowany.",
  },
  warned: { en: "You were warned.", tr: "Uyarılmıştın.", pl: "Ostrzegano cię." },
  dare: {
    en: "Can you make it to midnight?",
    tr: "Sen gece yarısına çıkabilir misin?",
    pl: "Dotrwasz do północy?",
  },
  shareText: {
    en: "I died at {time}: {title}. Can you make it to midnight?",
    tr: "Ölüm saatim {time}: {title}. Sen gece yarısına çıkabilir misin?",
    pl: "Moja godzina zgonu: {time}. {title}. Dotrwasz do północy?",
  },
} satisfies Record<string, Text>;

// Words on the survival screen and on its shared picture.
export const SURVIVAL = {
  closed: { en: "Case closed", tr: "Dosya kapandı", pl: "Sprawa zamknięta" },
  sawMidnight: { en: "You saw midnight", tr: "Gece yarısını gördün", pl: "Doczekałeś północy" },
  escapedTitle: {
    en: "The deaths you slipped past",
    tr: "Kıl payı kaçtığın ölümler",
    pl: "Śmierci, które cię minęły",
  },
  noEscapes: {
    en: "Not one trap came close today. Or you never set one.",
    tr: "Bugün hiçbir tuzak yaklaşmadı. Ya da hiç kurmadın.",
    pl: "Dziś żadna pułapka nie była blisko. Albo żadnej nie zastawiłeś.",
  },
  escapedCount: {
    en: "I made it to midnight and slipped past {count} deaths. Can you?",
    tr: "Gece yarısına çıktım, {count} ölümden kıl payı kaçtım. Sen yapabilir misin?",
    pl: "Dotrwałem do północy i ominąłem {count} śmierci. Dasz radę?",
  },
  again: { en: "Live the day again", tr: "Günü yeniden yaşa", pl: "Przeżyj ten dzień jeszcze raz" },
  share: { en: "Share your survival", tr: "Kurtuluşunu paylaş", pl: "Pochwal się przeżyciem" },
  label: { en: "Survived", tr: "Hayatta kaldın", pl: "Przeżyłeś" },
} satisfies Record<string, Text>;
