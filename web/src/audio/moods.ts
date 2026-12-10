import { engine } from "./synth";

// Strength of the effect: 0 none, 1 light, 2 strong.
export type Level = 0 | 1 | 2;

// The ringing's source and volume.
let ringing: { oscillator: OscillatorNode; gain: GainNode } | null = null;

// Mind: ringing in the ears. A thin tone that never stops.
export function setRinging(level: Level): void {
  // Leave if the engine is not ready.
  const audio = engine();
  if (!audio) return;
  // Create the source on first use.
  if (!ringing) {
    const oscillator = audio.context.createOscillator();
    oscillator.frequency.value = 5600;
    const gain = audio.context.createGain();
    gain.gain.value = 0;
    oscillator.connect(gain);
    gain.connect(audio.master);
    oscillator.start();
    ringing = { oscillator, gain };
  }
  // Set the volume smoothly.
  ringing.gain.gain.setTargetAtTime([0, 0.004, 0.012][level], audio.context.currentTime, 0.4);
}

// Silences every sound. Called when leaving the screen.
export function stopMoods(): void {
  setRinging(0);
}
