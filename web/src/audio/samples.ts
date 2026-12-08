// Short recorded sounds, decoded once and played through the game's volume and mute.
import { engine } from "./synth";

const buffers = new Map<string, Promise<AudioBuffer | null>>();

// Loads and decodes a sound ahead of time. A missing file stays silent.
export function loadSample(url: string): Promise<AudioBuffer | null> {
  let buffer = buffers.get(url);
  if (!buffer) {
    buffer = (async () => {
      const audio = engine();
      if (!audio) return null;
      try {
        const response = await fetch(url);
        if (!response.ok) return null;
        return await audio.context.decodeAudioData(await response.arrayBuffer());
      } catch {
        return null;
      }
    })();
    // Before the sound engine has started, try again next time.
    buffer.then((result) => result || buffers.delete(url));
    buffers.set(url, buffer);
  }
  return buffer;
}

// Plays a loaded sound now.
export async function playSample(url: string, volume = 1): Promise<void> {
  const audio = engine();
  const buffer = await loadSample(url);
  if (!audio || !buffer) return;
  const source = audio.context.createBufferSource();
  source.buffer = buffer;
  const gain = audio.context.createGain();
  gain.gain.value = volume;
  source.connect(gain);
  gain.connect(audio.master);
  source.start();
}
