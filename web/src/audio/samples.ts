// Recorded sounds, decoded once and played through the game's volume.
import { engine } from "./synth";

const buffers = new Map<string, Promise<AudioBuffer | null>>();
// Files the server does not have. They are not asked for again.
const missing = new Set<string>();
// Sounds already decoded, so they can start at once, in step with what happens on screen.
const ready = new Map<string, AudioBuffer>();

// Loads and decodes a sound ahead of time. A missing file stays silent.
export function loadSample(url: string): Promise<AudioBuffer | null> {
  let buffer = buffers.get(url);
  if (!buffer) {
    buffer = (async () => {
      const audio = engine();
      if (!audio || missing.has(url)) return null;
      try {
        const response = await fetch(url);
        if (!response.ok) {
          missing.add(url);
          return null;
        }
        return await audio.context.decodeAudioData(await response.arrayBuffer());
      } catch {
        return null;
      }
    })();
    buffer.then((result) => {
      if (result) ready.set(url, result);
      // Before the sound engine has started, try again next time.
      else buffers.delete(url);
    });
    buffers.set(url, buffer);
  }
  return buffer;
}

// Plays a decoded sound now. rate changes speed and pitch together; length, in seconds, cuts it short.
function start(
  buffer: AudioBuffer,
  volume: number,
  rate: number,
  length?: number,
  fadeIn = 0,
): AudioBufferSourceNode | null {
  const audio = engine();
  if (!audio) return null;
  const source = audio.context.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = rate;
  const gain = audio.context.createGain();
  gain.gain.value = volume;
  if (fadeIn > 0) {
    gain.gain.setValueAtTime(0, audio.context.currentTime);
    gain.gain.linearRampToValueAtTime(volume, audio.context.currentTime + fadeIn);
  }
  source.connect(gain);
  gain.connect(audio.master);
  if (length !== undefined) {
    // Fade the cut end so it does not click.
    const end = audio.context.currentTime + length / rate;
    gain.gain.setValueAtTime(volume, end - 0.04);
    gain.gain.linearRampToValueAtTime(0, end);
    source.start(0, 0, length);
  } else source.start();
  return source;
}

// Plays a sound, waiting for it to load if needed.
export async function playSample(url: string, volume = 1): Promise<void> {
  const buffer = await loadSample(url);
  if (buffer) start(buffer, volume, 1);
}

// Plays a sound only if it is already decoded, and says whether it did.
// If it is not ready yet, it starts loading for next time.
export function playNow(url: string, volume = 1, rate = 1, length?: number, fadeIn = 0): boolean {
  const buffer = ready.get(url);
  if (!buffer) {
    void loadSample(url);
    return false;
  }
  return start(buffer, volume, rate, length, fadeIn) !== null;
}

// Plays a decoded sound in a loop into the given node, for drones and beds.
export function loopInto(url: string, output: AudioNode): AudioBufferSourceNode | null {
  const audio = engine();
  const buffer = ready.get(url);
  if (!audio || !buffer) return null;
  const source = audio.context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.connect(output);
  source.start();
  return source;
}
