import { engine, tone, whenReady } from "./synth";

// Ambient sound volume.
let droneGain: GainNode | null = null;
// Heartbeat timer.
let heartTimer: number | null = null;
// Listeners told on every beat, so the screen pulses with the sound.
const beatListeners = new Set<() => void>();

// Listens to heartbeats. The returned function stops listening.
export function onBeat(listener: () => void): () => void {
  beatListeners.add(listener);
  return () => {
    beatListeners.delete(listener);
  };
}

// Start the hum once the audio engine is on.
whenReady((context, output) => {
  // Ambient level, starts silent.
  droneGain = context.createGain();
  droneGain.gain.value = 0;
  // A filter that cuts sharp sounds.
  const filter = context.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 170;
  filter.connect(droneGain);
  droneGain.connect(output);
  // Two close frequencies make a slow beat.
  [55, 55.7].forEach((frequency) => {
    const oscillator = context.createOscillator();
    oscillator.type = "sawtooth";
    oscillator.frequency.value = frequency;
    oscillator.connect(filter);
    oscillator.start();
  });
});

// Changes the ambient level smoothly.
export function setDrone(level: number): void {
  const audio = engine();
  // Leave if it is not ready.
  if (!audio || !droneGain) return;
  // Reach the new level in one second.
  droneGain.gain.setTargetAtTime(level, audio.context.currentTime, 0.6);
}

// The heartbeat now, so a moment that changes it can put it back afterwards.
let heartInterval = 0;
export function heartbeatNow(): number {
  return heartInterval;
}

// Sets the heartbeat: 0 stops it, any other number is milliseconds between beats.
export function setHeartbeat(interval: number): void {
  heartInterval = Math.max(0, interval);
  // Stop the old one.
  if (heartTimer !== null) window.clearInterval(heartTimer);
  heartTimer = null;
  // 0 means no beat.
  if (interval <= 0) return;
  // Double beat: lub-dub.
  const beat = () => {
    tone(60, 38, 0.13, 0.55);
    tone(52, 34, 0.15, 0.4, "sine", 0.18);
    // The screen pulses even when sound is off.
    beatListeners.forEach((listener) => listener());
  };
  // Start now, then repeat.
  beat();
  heartTimer = window.setInterval(beat, interval);
}
