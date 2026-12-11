import { useCallback, useEffect, useRef, useState } from "react";
import { enterScreen, newRun, startSession, track } from "./analytics/track";
import { fetchChapters, fetchStory, submitRun } from "./data/api";
import { choose, currentCard, newGame, replay } from "./game/engine";
import type { GameState, Language, RunStats, Side, Story, StorySummary } from "./game/types";
import { useFoundEndings } from "./hooks/useFoundEndings";
import { initialLanguage, saveLanguage } from "./i18n/languages";
import { UI } from "./i18n/ui";
import { DeathScreen } from "./screens/DeathScreen";
import { DeathsScreen } from "./screens/DeathsScreen";
import { MessageScreen } from "./screens/MessageScreen";
import { PlayScreen } from "./screens/PlayScreen";
import { RewindScreen } from "./screens/RewindScreen";
import { TitleScreen } from "./screens/TitleScreen";
import { VisionScreen } from "./screens/VisionScreen";
import { WinScreen } from "./screens/WinScreen";
// The frozen moment of a death and how long it stays before the death screen.
import { type DeathMoment, momentLength, newMoment } from "./components/DeathMoment";

// The game's screens.
type Screen = "loading" | "error" | "title" | "vision" | "play" | "end" | "rewind" | "deaths";

// Main component: decides which screen shows and holds the game state.
export function App() {
  // Chapter list.
  const [chapters, setChapters] = useState<StorySummary[]>([]);
  // The chosen chapter.
  const [story, setStory] = useState<Story | null>(null);
  // The screen shown.
  const [screen, setScreen] = useState<Screen>("loading");
  // Language.
  const [language, setLanguageState] = useState<Language>(initialLanguage);
  // The game's current state.
  const [state, setState] = useState<GameState | null>(null);
  // Which try this is.
  const [tries, setTries] = useState(0);
  // Stats from the server.
  const [stats, setStats] = useState<RunStats | null>(null);
  // Endings found.
  const { found, addFound } = useFoundEndings(story?.id ?? "");
  // The screen to return to from the death list.
  const returnTo = useRef<Screen>("end");
  // The time the rewind starts from.
  const rewindFrom = useRef("23:40");
  // The screen is cracking: the death screen opens when it is done.
  const [dying, setDying] = useState(false);
  // The last death's moment: the second its clock stopped at.
  const [moment, setMoment] = useState<DeathMoment | null>(null);
  // Rewinding: how many choices of the dead run are kept. null: the day starts over.
  const [keep, setKeep] = useState<number | null>(null);
  // The last rewind kept this many choices. Dying right there again rewinds one card further.
  const lastKept = useRef<number | null>(null);

  // Keep the page language current. The tab title stays "Till Midnight" from index.html.
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  // Anonymous analytics: the visit starts once, and every screen change is timed.
  useEffect(() => startSession(), []);
  useEffect(() => enterScreen(screen), [screen]);
  // When the card on screen appeared, to time each choice.
  const cardShown = useRef(0);
  // When the run started, to time a whole run.
  const runStarted = useRef(0);
  useEffect(() => {
    cardShown.current = Date.now();
  }, [state?.index]);

  // Changes the language: every text reads this value, so it changes at once.
  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    saveLanguage(next);
    track("language", { x: next });
  }, []);

  // Load the chapter list once.
  useEffect(() => {
    fetchChapters()
      .then((loaded) => {
        setChapters(loaded);
        setScreen("title");
      })
      .catch(() => setScreen("error"));
  }, []);

  // Loads the chosen chapter and starts the vision.
  const pickChapter = useCallback((id: string) => {
    track("chapter", { chapter: id });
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

  // Starts a new run. After a rewind, the run goes on from the kept choices.
  const startRun = useCallback(() => {
    if (!story) return;
    const kept = keep !== null && state ? state.choices.slice(0, keep) : null;
    lastKept.current = kept ? kept.length : null;
    newRun();
    runStarted.current = Date.now();
    track("run", { chapter: story.id, n: tries + 1, x: kept ? "rewind" : "fresh" });
    setState(kept ? replay(story, kept) : newGame(story));
    setStats(null);
    setTries((count) => count + 1);
    setScreen("play");
  }, [story, keep, state, tries]);

  // Applies a choice.
  const onChoose = useCallback(
    (side: Side) => {
      if (!story || !state || dying) return;
      const next = choose(story, state, side);
      track("choice", {
        chapter: story.id,
        card: currentCard(story, state).id,
        side: side === "left" ? "L" : "R",
        n: state.choices.length,
        ms: Date.now() - cardShown.current,
      });
      // If the game goes on, continue.
      if (!next.endingId) {
        setState(next);
        return;
      }
      // Add to the endings found.
      addFound(next.endingId);
      // Tell the server. If it fails the game goes on; only the stats are missing.
      submitRun(story, next.choices)
        .then(setStats)
        .catch(() => setStats(null));
      // The time the rewind starts from.
      rewindFrom.current = next.index >= 0 ? story.cards[next.index].time : "00:00";
      // Where a rewind goes: the card of the fatal choice. Dying there again goes one card further back.
      let back = next.choices.length - 1;
      if (lastKept.current !== null && back <= lastKept.current) back = lastKept.current - 1;
      setKeep(Math.max(0, back));
      setMoment(newMoment());
      const ending = story.endings.find((item) => item.id === next.endingId);
      track(ending?.won ? "win" : "death", {
        chapter: story.id,
        ending: next.endingId,
        n: next.choices.length,
        ms: Date.now() - runStarted.current,
      });
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (ending?.won || calm) {
        setState(next);
        setScreen("end");
        return;
      }
      // A death: the last card freezes on screen for a moment, then the death screen.
      setDying(true);
      window.setTimeout(() => {
        setDying(false);
        setState(next);
        setScreen("end");
      }, momentLength());
    },
    [story, state, addFound, dying],
  );

  // Screens shown before the story arrives.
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

  // Shared props.
  const common = { story, language, onLanguage: setLanguage };
  // Number of deaths found.
  const foundDeaths = story.deaths.filter((id) => found.includes(id)).length;
  // Opens the death list.
  const openDeaths = () => {
    track("deaths-list", { chapter: story.id });
    returnTo.current = "end";
    setScreen("deaths");
  };
  // Goes back to the chapter list.
  const openChapters = () => setScreen("title");
  // The time of the card a rewind goes back to. null when it would be the start of the day anyway.
  const rewindTo =
    keep !== null && keep > 0 && state
      ? currentCard(story, replay(story, state.choices.slice(0, keep))).time
      : null;
  // Rewinds to that card.
  const rewindToCard = () => {
    track("rewind", { chapter: story.id });
    setScreen("rewind");
  };
  // Starts the whole day over.
  const startOver = () => {
    track("restart", { chapter: story.id });
    setKeep(null);
    lastKept.current = null;
    setScreen("rewind");
  };

  // Pick the screen.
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
          moment={moment}
          onMenu={() => {
            track("quit", { chapter: story.id, card: currentCard(story, state!).id });
            openChapters();
          }}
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
      // The ending reached.
      const ending = story.endings.find((item) => item.id === state!.endingId)!;
      // Survival or death?
      return ending.won ? (
        <WinScreen
          {...common}
          ending={ending}
          state={state!}
          found={foundDeaths}
          tries={tries}
          onAgain={startOver}
          onDeaths={openDeaths}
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
          moment={moment}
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
