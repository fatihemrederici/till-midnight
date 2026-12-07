// The sound of phone glass breaking, built from noise and short tones, so no recording is needed.
// Three layers: the sharp hit, the crackle of the crack running through the glass, and small
// pieces of glass ringing as they settle. A low thud underneath is the phone itself.
import { engine, tone } from "./synth";

// Length of the sound.
const SECONDS = 1.1;

export function glassBreak(): void {
  const audio = engine();
  if (!audio) return;
  const { context, master } = audio;
  const rate = context.sampleRate;
  const buffer = context.createBuffer(2, Math.ceil(rate * SECONDS), rate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);

  // Adds a short burst of noise that fades in tau seconds, placed between the two ears.
  const burst = (at: number, length: number, tau: number, volume: number, pan: number) => {
    const start = Math.floor(at * rate);
    const samples = Math.floor(length * rate);
    for (let i = 0; i < samples && start + i < left.length; i++) {
      const value = (Math.random() * 2 - 1) * volume * Math.exp(-i / rate / tau);
      left[start + i] += value * (1 - pan);
      right[start + i] += value * (1 + pan);
    }
  };
  // Adds a small ringing piece of glass: a high note with the out-of-tune overtones of glass.
  const ring = (at: number, frequency: number, tau: number, volume: number, pan: number) => {
    const start = Math.floor(at * rate);
    const samples = Math.floor(tau * 6 * rate);
    for (let i = 0; i < samples && start + i < left.length; i++) {
      const t = i / rate;
      const fade = Math.exp(-t / tau);
      const value =
        volume *
        fade *
        (Math.sin(2 * Math.PI * frequency * t) +
          0.5 * Math.sin(2 * Math.PI * frequency * 2.76 * t) +
          0.25 * Math.sin(2 * Math.PI * frequency * 5.4 * t));
      left[start + i] += value * (1 - pan);
      right[start + i] += value * (1 + pan);
    }
  };

  // The hit: one very short, very loud click.
  burst(0, 0.012, 0.0018, 1, 0);
  // The crackle: many tiny clicks, dense at first, thinning out as the crack slows down.
  for (let i = 0; i < 46; i++) {
    const at = 0.004 + 0.36 * Math.pow(Math.random(), 1.7);
    const volume = 0.75 * (1 - at / 0.42) * (0.35 + 0.65 * Math.random());
    burst(at, 0.006, 0.0005 + Math.random() * 0.0012, volume, Math.random() * 1.2 - 0.6);
  }
  // The pieces: a few small rings, here and there.
  for (let i = 0; i < 8; i++) {
    ring(
      0.05 + Math.random() * 0.6,
      2600 + Math.random() * 4600,
      0.025 + Math.random() * 0.07,
      0.05 + Math.random() * 0.06,
      Math.random() * 1.4 - 0.7,
    );
  }

  // Low rumble cut off, so only the glass is heard; then a little louder.
  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.value = 900;
  const gain = context.createGain();
  gain.gain.value = 0.9;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  source.start();

  // The phone: a dull thud under the glass.
  tone(120, 42, 0.32, 0.55);
}
