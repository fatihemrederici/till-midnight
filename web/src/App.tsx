// React araçları.
import { useCallback, useEffect, useRef, useState } from "react";
// Sunucu çağrıları.
import { fetchChapters, fetchStory, submitRun } from "./data/api";
// Motor.
import { choose, currentCard, newGame, replay } from "./game/engine";
// Tipler.
import type { GameState, Language, RunStats, Side, Story, StorySummary } from "./game/types";
// Bulunan sonlar.
import { useFoundEndings } from "./hooks/useFoundEndings";
// Dil.
import { initialLanguage, saveLanguage } from "./i18n/languages";
// Yazılar.
import { UI } from "./i18n/ui";
// Ekranlar.
import { DeathScreen } from "./screens/DeathScreen";
import { DeathsScreen } from "./screens/DeathsScreen";
import { MessageScreen } from "./screens/MessageScreen";
import { PlayScreen } from "./screens/PlayScreen";
import { RewindScreen } from "./screens/RewindScreen";
import { TitleScreen } from "./screens/TitleScreen";
import { VisionScreen } from "./screens/VisionScreen";
import { WinScreen } from "./screens/WinScreen";
// The broken glass of a death and how long it stays before the death screen.
import { type Breakage, CRACK_MS, newBreakage } from "./components/DeathCrack";

// Oyunun ekranları.
type Screen = "loading" | "error" | "title" | "vision" | "play" | "end" | "rewind" | "deaths";

// Ana bileşen: Hangi ekranın görüneceğine karar verir ve oyun durumunu tutar.
export function App() {
  // Bölüm listesi.
  const [chapters, setChapters] = useState<StorySummary[]>([]);
  // Seçilen bölüm.
  const [story, setStory] = useState<Story | null>(null);
  // Görünen ekran.
  const [screen, setScreen] = useState<Screen>("loading");
  // Dil.
  const [language, setLanguageState] = useState<Language>(initialLanguage);
  // Oyunun anlık hali.
  const [state, setState] = useState<GameState | null>(null);
  // Kaçıncı deneme.
  const [tries, setTries] = useState(0);
  // Sunucudan gelen istatistikler.
  const [stats, setStats] = useState<RunStats | null>(null);
  // Bulunan sonlar.
  const { found, addFound } = useFoundEndings(story?.id ?? "");
  // Ölüm listesinden dönülecek ekran.
  const returnTo = useRef<Screen>("end");
  // Geri sarmanın başladığı saat.
  const rewindFrom = useRef("23:40");
  // The screen is cracking: the death screen opens when it is done.
  const [dying, setDying] = useState(false);
  // The crack of the last death, shown again on the death screen and on the shared picture.
  const [breakage, setBreakage] = useState<Breakage | null>(null);
  // Rewinding: how many choices of the dead run are kept. null: the day starts over.
  const [keep, setKeep] = useState<number | null>(null);
  // The last rewind kept this many choices. Dying right there again rewinds one card further.
  const lastKept = useRef<number | null>(null);

  // Sayfanın dilini güncel tut. The tab title stays "Till Midnight" from index.html.
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  // Dili değiştirir: Tüm metinler bu değerden okunduğu için anında değişir.
  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    saveLanguage(next);
  }, []);

  // Bölüm listesini bir kere yükle.
  useEffect(() => {
    fetchChapters()
      .then((loaded) => {
        setChapters(loaded);
        setScreen("title");
      })
      .catch(() => setScreen("error"));
  }, []);

  // Seçilen bölümü yükleyip kehaneti başlatır.
  const pickChapter = useCallback((id: string) => {
    setScreen("loading");
    fetchStory(id)
      .then((loaded) => {
        setStory(loaded);
        setTries(0);
        setKeep(null);
        lastKept.current = null;
        setScreen("vision");
      })
      .catch(() => setScreen("error"));
  }, []);

  // Yeni koşu başlatır. After a rewind, the run goes on from the kept choices.
  const startRun = useCallback(() => {
    if (!story) return;
    const kept = keep !== null && state ? state.choices.slice(0, keep) : null;
    lastKept.current = kept ? kept.length : null;
    setState(kept ? replay(story, kept) : newGame(story));
    setStats(null);
    setTries((count) => count + 1);
    setScreen("play");
  }, [story, keep, state]);

  // Seçimi uygular.
  const onChoose = useCallback(
    (side: Side) => {
      if (!story || !state || dying) return;
      const next = choose(story, state, side);
      // Oyun sürüyorsa devam.
      if (!next.endingId) {
        setState(next);
        return;
      }
      // Bulunan sonlara ekle.
      addFound(next.endingId);
      // Sunucuya bildir. Hata olursa oyun yine sürer, sadece istatistik gelmez.
      submitRun(story, next.choices)
        .then(setStats)
        .catch(() => setStats(null));
      // Geri sarmanın başlayacağı saat.
      rewindFrom.current = next.index >= 0 ? story.cards[next.index].time : "00:00";
      // Where a rewind goes: the card of the fatal choice. Dying there again goes one card further back.
      let back = next.choices.length - 1;
      if (lastKept.current !== null && back <= lastKept.current) back = lastKept.current - 1;
      setKeep(Math.max(0, back));
      const broken = newBreakage();
      setBreakage(broken);
      const ending = story.endings.find((item) => item.id === next.endingId);
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (ending?.won || calm) {
        setState(next);
        setScreen("end");
        return;
      }
      // A death: the last card stays on screen while the glass cracks, then the death screen.
      setDying(true);
      window.setTimeout(() => {
        setDying(false);
        setState(next);
        setScreen("end");
      }, CRACK_MS);
    },
    [story, state, addFound, dying],
  );

  // Hikâye gelmeden gösterilen ekranlar.
  if (screen === "error") return <MessageScreen message={UI.error[language]} />;
  if (screen === "loading") return <MessageScreen message={UI.loading[language]} />;
  if (screen === "title" || !story) {
    return (
      <TitleScreen
        chapters={chapters}
        language={language}
        onLanguage={setLanguage}
        onPick={pickChapter}
      />
    );
  }

  // Ortak özellikler.
  const common = { story, language, onLanguage: setLanguage };
  // Bulunan ölüm sayısı.
  const foundDeaths = story.deaths.filter((id) => found.includes(id)).length;
  // Ölüm listesini açar.
  const openDeaths = () => {
    returnTo.current = "end";
    setScreen("deaths");
  };
  // Bölüm listesine döner.
  const openChapters = () => setScreen("title");
  // The time of the card a rewind goes back to. null when it would be the start of the day anyway.
  const rewindTo =
    keep !== null && keep > 0 && state
      ? currentCard(story, replay(story, state.choices.slice(0, keep))).time
      : null;
  // Rewinds to that card.
  const rewindToCard = () => setScreen("rewind");
  // Starts the whole day over.
  const startOver = () => {
    setKeep(null);
    lastKept.current = null;
    setScreen("rewind");
  };

  // Ekranı seç.
  switch (screen) {
    case "vision":
      return <VisionScreen story={story} language={language} onDone={startRun} />;
    case "play":
      return (
        <PlayScreen
          {...common}
          state={state!}
          tries={tries}
          onChoose={onChoose}
          dying={dying}
          breakage={breakage}
        />
      );
    case "rewind":
      return (
        <RewindScreen
          from={rewindFrom.current}
          to={rewindTo ?? story.cards[0].time}
          onDone={startRun}
        />
      );
    case "deaths":
      return <DeathsScreen {...common} found={found} onBack={() => setScreen(returnTo.current)} />;
    case "end": {
      // Ulaşılan son.
      const ending = story.endings.find((item) => item.id === state!.endingId)!;
      // Kurtuluş mu ölüm mü?
      return ending.won ? (
        <WinScreen
          language={language}
          onLanguage={setLanguage}
          ending={ending}
          tries={tries}
          onAgain={startOver}
          onChapters={openChapters}
        />
      ) : (
        <DeathScreen
          {...common}
          ending={ending}
          state={state!}
          stats={stats}
          found={foundDeaths}
          tries={tries}
          breakage={breakage}
          rewindTo={rewindTo}
          onRewind={rewindToCard}
          onStartOver={startOver}
          onDeaths={openDeaths}
          onChapters={openChapters}
        />
      );
    }
    default:
      return null;
  }
}
