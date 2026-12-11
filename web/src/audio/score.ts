// Background: music that changes with the time and ambience that changes with the place.
// Files live in web/public/audio. If one is missing, that layer stays silent and the game still works.

import { engine } from "./synth";
import { toMinutes } from "../game/clock";
import type { Place } from "../game/types";
import { ambienceChoices, startsFromBeginning } from "./chapterAmbience";

// Two layers: music and ambience.
type LayerName = "music" | "ambience";
// The track playing on a layer.
type Playing = { name: string; key: string; source: AudioBufferSourceNode; gain: GainNode };

// Crossfade lengths (seconds): tracks blend slowly. Music changes over a longer time.
const CROSSFADE: Record<LayerName, number> = { music: 5, ambience: 2.5 };
// When the night music starts (minutes).
const NIGHT_FROM = 22 * 60;
// Layer volumes. They stay under the effects.
const VOLUME: Record<LayerName, number> = { music: 0.32, ambience: 0.22 };

// Loaded audio files. The same file is never downloaded twice.
const buffers = new Map<string, Promise<AudioBuffer | null>>();
// The track now playing on each layer.
const playing: Record<LayerName, Playing | null> = { music: null, ambience: null };
// The track wanted on each layer. When loading ends, we check it is still wanted.
const wanted: Record<LayerName, string | null> = { music: null, ambience: null };

// Music: day until home, evening at home until 22:00, then night.
export function musicFor(time: string, place: Place): string {
  if (toMinutes(time) >= NIGHT_FROM) return "night";
  return place === "home" ? "evening" : "day";
}

// Ambience by place: the street, the workplace, or the quiet of home.
export function ambienceFor(place: Place): string {
  return place;
}

// Downloads and decodes an audio file. null if it is missing or broken.
function load(path: string): Promise<AudioBuffer | null> {
  const audio = engine();
  if (!audio) return Promise.resolve(null);
  let buffer = buffers.get(path);
  if (!buffer) {
    buffer = fetch(path)
      .then((response) => (response.ok ? response.arrayBuffer() : null))
      .then((data) => (data ? audio.context.decodeAudioData(data) : null))
      .catch(() => null);
    buffers.set(path, buffer);
  }
  return buffer;
}

// Fades the playing track out over the given time and stops it.
function fadeOut(layer: LayerName, seconds: number): void {
  const audio = engine();
  const current = playing[layer];
  if (!audio || !current) return;
  const now = audio.context.currentTime;
  current.gain.gain.cancelScheduledValues(now);
  current.gain.gain.setValueAtTime(current.gain.gain.value, now);
  current.gain.gain.linearRampToValueAtTime(0, now + seconds);
  current.source.stop(now + seconds + 0.05);
  playing[layer] = null;
}

// Plays the wanted track on a layer. Does nothing if it is already playing.
// With several choices, the first one whose file exists is played.
async function play(layer: LayerName, choices: string | string[]): Promise<void> {
  const names = typeof choices === "string" ? [choices] : choices;
  const key = names.join("|");
  wanted[layer] = key;
  if (playing[layer]?.key === key) return;
  let name = names[0];
  let buffer: AudioBuffer | null = null;
  for (name of names) {
    buffer = await load(`/audio/${layer}/${name}.mp3`);
    if (buffer) break;
  }
  const audio = engine();
  // Give up if the player moved on while loading.
  if (!audio || wanted[layer] !== key) return;
  // The same file as before (another card with the same sound): it keeps playing.
  const current = playing[layer];
  if (current?.name === name) {
    current.key = key;
    return;
  }
  fadeOut(layer, CROSSFADE[layer]);
  if (!buffer) return;
  // The new track starts silent and rises slowly. It loops.
  const source = audio.context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const gain = audio.context.createGain();
  const now = audio.context.currentTime;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(VOLUME[layer], now + CROSSFADE[layer]);
  source.connect(gain);
  gain.connect(audio.master);
  // Start at a random point, not always the beginning, so each game does not hear the same moment.
  // A recording that tells a moment starts from its beginning, and comes in faster.
  const fromStart = startsFromBeginning(name);
  if (fromStart) {
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(VOLUME[layer], now + 0.6);
  }
  source.start(now, fromStart ? 0 : Math.random() * buffer.duration);
  playing[layer] = { name, key, source, gain };
}

// Called when the card changes: plays the music and ambience that fit the time, place and card.
export function setScore(time: string, place: Place, storyId = "", cardId = ""): void {
  void play("music", musicFor(time, place));
  void play("ambience", storyId ? ambienceChoices(storyId, cardId, place) : ambienceFor(place));
}

// Called when leaving the game. On death the music cuts off, so the fade is short.
export function stopScore(seconds = 0.15): void {
  wanted.music = null;
  wanted.ambience = null;
  fadeOut("music", seconds);
  fadeOut("ambience", seconds);
}
