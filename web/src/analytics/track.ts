// Anonymous play analytics: what people do in the game, never who they are.
// Events go out in small batches to /api/track, a Cloudflare Pages Function that stores them in D1.
// Only the published demo sends anything; local development and the tests stay silent.
// No names, no IP addresses, no cookies. A random id kept in this browser tells visits apart,
// and a browser that asks not to be tracked sends nothing at all.
import { readValue, writeValue } from "../data/storage";

// What one event can carry. Short keys keep the batches small.
export type EventData = {
  chapter?: string;
  card?: string;
  ending?: string;
  side?: string;
  // A duration in milliseconds.
  ms?: number;
  // A count or an index.
  n?: number;
  // One more short detail, such as "skipped" or the name of a screen.
  x?: string;
};
// t: the kind of event. r: the run it belongs to, if any.
type Event = EventData & { t: string; ts: number; r?: string };

// Where events go, and how often.
const ENDPOINT = "/api/track";
const FLUSH_MS = 5000;
const MAX_BATCH = 50;

// Sends only from the published site, and never when the browser asks not to be tracked.
function enabled(): boolean {
  if (import.meta.env.MODE !== "demo" || typeof window === "undefined") return false;
  if (/^(localhost|127\.|192\.168\.|\[::1\])/.test(location.hostname)) return false;
  return navigator.doNotTrack !== "1";
}
const ON = enabled();

// A random id for this browser, kept between visits, and one for this visit.
function randomId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}
let visitor = "";
let newVisitor = false;
const session = randomId();
// The run being played; a new one starts with every run, rewinds included.
let run = "";

let queue: Event[] = [];
let timer: number | null = null;

// Who is sending: the same for every event of a visit.
function context() {
  const phone = window.matchMedia("(pointer: coarse)").matches;
  const standalone = window.matchMedia("(display-mode: standalone)").matches;
  return {
    visitor,
    session,
    lang: document.documentElement.lang || "en",
    device: `${phone ? "phone" : "desktop"}${standalone ? "-app" : ""}`,
  };
}

// Sends what is waiting. On the way out of the page, the browser's beacon still delivers it.
function flush(leaving = false): void {
  if (timer !== null) {
    window.clearTimeout(timer);
    timer = null;
  }
  if (!ON || queue.length === 0) return;
  const batch = queue.slice(0, MAX_BATCH);
  queue = queue.slice(MAX_BATCH);
  const body = JSON.stringify({ ctx: context(), events: batch });
  if (leaving && navigator.sendBeacon) {
    navigator.sendBeacon(ENDPOINT, new Blob([body], { type: "application/json" }));
  } else {
    void fetch(ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => undefined);
  }
  if (queue.length > 0) flush(leaving);
}

// Records one event. It is sent within a few seconds, together with the ones around it.
export function track(type: string, data: EventData = {}): void {
  if (!ON) return;
  queue.push({ ...data, t: type, ts: Date.now(), ...(run ? { r: run } : {}) });
  if (timer === null) timer = window.setTimeout(() => flush(), FLUSH_MS);
}

// A new run of a chapter begins: its events are grouped under a fresh id.
export function newRun(): void {
  run = randomId();
}

// The screen on view and how long it stayed there.
let screen = "";
let screenSince = 0;
export function enterScreen(name: string): void {
  if (!ON || name === screen) return;
  const now = Date.now();
  if (screen) track("screen", { x: screen, ms: now - screenSince });
  screen = name;
  screenSince = now;
}

// Time the page was actually in front of the player, counted only while it is visible.
let visibleSince = 0;
function reportVisibleTime(): void {
  if (visibleSince === 0) return;
  track("active", { ms: Date.now() - visibleSince });
  visibleSince = 0;
}

// Starts the visit: called once when the game opens.
let started = false;
export function startSession(): void {
  if (!ON || started) return;
  started = true;
  visitor = readValue("visitor") ?? "";
  if (!visitor) {
    visitor = randomId();
    newVisitor = true;
    writeValue("visitor", visitor);
  }
  visibleSince = document.visibilityState === "visible" ? Date.now() : 0;
  let referrer = "";
  try {
    referrer = document.referrer ? new URL(document.referrer).hostname : "";
  } catch {
    referrer = "";
  }
  track("session", { x: newVisitor ? "new" : "returning", card: referrer.slice(0, 60) });
  // Hidden or closed: the time so far and the screen, sent at once. A run left halfway needs no
  // event of its own: the statistics find runs that never reached an ending.
  const leave = () => {
    reportVisibleTime();
    const shown = Date.now() - screenSince;
    if (screen && shown > 500) track("screen", { x: screen, ms: shown });
    screenSince = Date.now();
    flush(true);
  };
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") return leave();
    visibleSince = Date.now();
    screenSince = Date.now();
  });
  window.addEventListener("pagehide", leave);
}
