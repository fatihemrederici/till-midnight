// Most sounds are made in code: nothing to download, no licence issues.
// Web Audio: sound sources (oscillators, noise) go through filters and volume.

import { readValue, writeValue } from "../data/storage";

// The audio engine. Browsers do not allow starting it before the first tap, so it starts empty.
let context: AudioContext | null = null;
// The main volume every sound passes through.
let master: GainNode | null = null;
// Muted?
let muted = readValue("muted") === "1";
// Jobs to run when the engine is ready (like the ambience).
let onReady: ((context: AudioContext, output: GainNode) => void) | null = null;

// Returns the engine and main output if they are ready.
export function engine(): { context: AudioContext; master: GainNode } | null {
  // null if not ready.
  return context && master ? { context, master } : null;
}

// Saves a job to run when the engine first starts.
export function whenReady(action: (context: AudioContext, output: GainNode) => void): void {
  onReady = action;
}

export function isMuted(): boolean {
  return muted;
}

// Turns sound on or off.
export function setMuted(value: boolean): void {
  muted = value;
  // Remember the choice.
  writeValue("muted", value ? "1" : "0");
  // Affect the sound playing now.
  if (master && context) master.gain.setTargetAtTime(value ? 0 : 1, context.currentTime, 0.02);
}

// Called on the first tap: starts the audio engine.
export function unlockAudio(): void {
  // Without audio support the game runs silent.
  const Engine = window.AudioContext;
  if (!Engine) return;
  // Create it the first time.
  if (!context) {
    context = new Engine();
    // Main volume.
    master = context.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(context.destination);
    // Run the waiting jobs.
    onReady?.(context, master);
  }
  // Resume if the browser suspended it.
  if (context.state === "suspended") void context.resume();
}

// Plays a short tone that slides from one frequency to another and fades.
export function tone(
  from: number,
  to: number,
  duration: number,
  volume: number,
  type: OscillatorType = "sine",
  delay = 0,
): void {
  // Leave if there is no engine.
  if (!context || !master) return;
  // Start time.
  const at = context.currentTime + delay;
  // Tone source.
  const oscillator = context.createOscillator();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, at);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, to), at + duration);
  // Volume curve.
  const gain = context.createGain();
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  // Connect and play.
  oscillator.connect(gain);
  gain.connect(master);
  oscillator.start(at);
  oscillator.stop(at + duration + 0.02);
}

// Plays a short burst of noise: swipes, hits and glass all come from this.
// reverse: ends rising, which feels like rewinding.
export function noise(
  duration: number,
  volume: number,
  frequency: number,
  type: BiquadFilterType = "lowpass",
  reverse = false,
): void {
  // Leave if there is no engine.
  if (!context || !master) return;
  // Start time.
  const at = context.currentTime;
  // A sound buffer full of random samples.
  const buffer = context.createBuffer(
    1,
    Math.ceil(context.sampleRate * duration),
    context.sampleRate,
  );
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  // The source that plays the buffer.
  const source = context.createBufferSource();
  source.buffer = buffer;
  // A filter that sets the sound's character.
  const filter = context.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = frequency;
  // Volume curve.
  const gain = context.createGain();
  gain.gain.setValueAtTime(reverse ? 0.0001 : volume, at);
  gain.gain.exponentialRampToValueAtTime(reverse ? volume : 0.0001, at + duration);
  // Connect and play.
  source.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  source.start(at);
}
