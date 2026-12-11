import { loadSample, playNow } from "./samples";
import { hasVideo, isFilmed, type ShotRole } from "../game/visionShots";
import { engine, noise, tone } from "./synth";

// Recorded sounds in public/audio/sfx. Each one replaces a sound made in code; until a file has
// loaded, or if it is missing, the sound made in code plays instead, so the game is never silent.
export const RECORDED = [
  "swipe",
  "tick",
  "thud",
  "heartbeat",
  "message",
  "bell",
  "win",
  "clock-tick",
  "clock-tock",
  "vision-hit",
  "vision-end",
] as const;
export const recordedUrl = (name: (typeof RECORDED)[number]) => `/audio/sfx/${name}.mp3`;

// Starts loading every recording once the sound engine is on.
let warmed = false;
function warm() {
  if (warmed || !engine()) return;
  warmed = true;
  RECORDED.forEach((name) => playNow(recordedUrl(name), 0));
}

// Each chapter's vision can have its own sound for every cut: vision-fd-1.mp3 and so on.
const CHAPTER_CODES: Record<string, string> = {
  "first-day": "fd",
  "last-flight": "lf",
  "new-years-eve": "nye",
};
export function visionCutUrl(storyId: string, cut: number): string | null {
  const code = CHAPTER_CODES[storyId];
  return code ? `/audio/sfx/vision-${code}-${cut + 1}.mp3` : null;
}

// Loads the given recordings, for a scene that must not start with the sound made in code.
// Gives up after `wait` milliseconds, so a slow network never holds the game back for long.
export function soundsReady(
  names: (typeof RECORDED)[number][],
  urls: string[] = [],
  wait = 800,
): Promise<void> {
  warm();
  const all = [...names.map(recordedUrl), ...urls];
  const loads = Promise.all(all.map((url) => loadSample(url))).then(() => {});
  return Promise.race([loads, new Promise<void>((done) => window.setTimeout(done, wait))]);
}

// A recording played the way a person would: never twice exactly the same. Each time it is a
// little faster or slower and a little louder or softer.
function real(
  name: (typeof RECORDED)[number],
  volume: number,
  made: () => void,
  spread = 0.06,
  base = 1,
) {
  warm();
  const rate = base * (1 + (Math.random() * 2 - 1) * spread);
  const loudness = volume * (0.88 + Math.random() * 0.24);
  if (!playNow(recordedUrl(name), loudness, rate)) made();
}

// One-shot sounds in the game.
export const sfx = {
  // Paper flicked away as the card flies.
  swipe: () => real("swipe", 0.4, () => noise(0.18, 0.22, 2400, "bandpass"), 0.1),
  // A small tick when the swipe crosses the decision line.
  snap: () => tone(1100, 700, 0.03, 0.05, "square"),
  // The clock moving on.
  tick: () =>
    real("tick", 0.35, () => {
      tone(1800, 1200, 0.025, 0.06, "square");
      tone(1400, 900, 0.025, 0.05, "square", 0.14);
    }),
  // A low hit when a meter drops.
  thud: () =>
    real("thud", 0.6, () => {
      tone(90, 40, 0.22, 0.4);
      noise(0.08, 0.1, 500);
    }),
  // A soft breath when a meter rises.
  relief: () => tone(330, 440, 0.25, 0.05, "triangle"),
  // A hidden trap was set: a distant creak you cannot place.
  trap: () => {
    tone(210, 150, 0.6, 0.035, "triangle");
    noise(0.4, 0.025, 380, "bandpass");
  },
  // TV static.
  static: () => noise(0.22, 0.09, 4200, "highpass"),
  // The last hour: a distant bell.
  bell: () =>
    real(
      "bell",
      0.45,
      () => {
        tone(220, 218, 3, 0.16);
        tone(441, 438, 2.2, 0.06);
        tone(663, 660, 1.4, 0.035, "triangle");
      },
      0.02,
    ),
  // A shot of the opening vision: its own sound, if the chapter has one, played the way its role
  // asks. Without one, only the disaster and the end make a sound; the rest is silence.
  visionShot: (storyId: string, shot: number, role: ShotRole) => {
    const url = visionCutUrl(storyId, shot);
    // A filmed vision plays only the films' own sound, in step with the picture.
    if (isFilmed(storyId)) {
      if (url && hasVideo(storyId, shot)) playNow(url, 1);
      return;
    }
    const how = {
      calm: { volume: 0.7, fadeIn: 1.0 },
      tension: { volume: 0.8, fadeIn: 0.4 },
      chaos: { volume: 1, fadeIn: 0 },
      after: { volume: 0.75, fadeIn: 0.15 },
      end: { volume: 0.55, fadeIn: 0 },
    }[role];
    const own = url !== null && playNow(url, how.volume, 1, undefined, how.fadeIn);
    if (role === "end") sfx.crash();
    else if (role === "chaos" && !own) real("vision-hit", 0.9, () => sfx.flash());
  },
  // Each image in the vision: a hit and a crackle.
  flash: () =>
    real("vision-hit", 0.8, () => {
      tone(70, 30, 0.5, 0.5);
      noise(0.35, 0.22, 3000, "highpass");
    }),
  // When the eyes close: a muffled, soft close.
  lidClose: () => {
    tone(120, 60, 0.18, 0.14);
    noise(0.16, 0.05, 420);
  },
  // When the eyes snap open: a quick breath in.
  gasp: () => noise(0.32, 0.07, 900, "bandpass", true),
  // As the eyes grow heavy: a slow breath out.
  exhale: () => noise(1.1, 0.045, 600, "bandpass"),
  // The end of the vision: glass and water.
  crash: (volume = 1) =>
    real(
      "vision-end",
      volume,
      () => {
        noise(1.2, 0.5, 1800, "highpass");
        noise(1.6, 0.5, 300);
        tone(120, 25, 1.4, 0.6, "sawtooth");
      },
      0,
    ),
  // Death: clashing sounds and a low fall.
  death: () => {
    [233, 247, 311, 370].forEach((frequency) =>
      tone(frequency, frequency / 2.2, 1.5, 0.14, "sawtooth"),
    );
    tone(80, 22, 1.6, 0.7);
    noise(0.5, 0.35, 800);
  },
  // Each step of the chain.
  chain: () => tone(160, 90, 0.16, 0.25),
  // Time rewinding.
  rewind: () => {
    noise(1.1, 0.3, 1600, "bandpass", true);
    tone(200, 1600, 1.1, 0.1, "sawtooth");
  },
  // The moment of death: a dull hit, then a thin ringing in the ears that slowly fades.
  impact: () => {
    tone(95, 32, 0.6, 0.7);
    noise(0.3, 0.35, 320);
    tone(4100, 4060, 2.4, 0.03);
    tone(4130, 4100, 2.2, 0.015);
  },
  // A vision of a death coming: the sound drains away and a whine rises in the ears.
  foresee: () => {
    noise(1.3, 0.2, 1200, "bandpass", true);
    tone(160, 1300, 1.3, 0.05, "sawtooth");
    tone(55, 40, 1.3, 0.3);
  },
  // A narrow escape: the same deep boom as the last frame of the opening vision.
  nearMiss: () =>
    real(
      "vision-end",
      0.85,
      () => {
        tone(70, 26, 1.1, 0.75);
        noise(0.5, 0.32, 700);
        noise(0.9, 0.12, 2600, "bandpass", true);
      },
      0.03,
    ),

  // A wall clock in a quiet room: tick and tock. hurry: louder and sharper, the last seconds.
  clockTick: (tick: boolean, hurry: boolean) =>
    real(
      tick ? "clock-tick" : "clock-tock",
      hurry ? 0.9 : 0.55,
      () => {
        const pitch = tick ? 1650 : 1250;
        tone(pitch, pitch * 0.6, 0.035, hurry ? 0.16 : 0.09, "triangle");
        noise(0.03, hurry ? 0.12 : 0.06, tick ? 3200 : 2400, "bandpass");
      },
      0.02,
    ),

  // Time is up: a short, dull drop.
  timeUp: () => {
    tone(180, 45, 0.35, 0.5, "sawtooth");
    noise(0.2, 0.25, 600);
  },
  // Time slowing down in a vision: the clock, deeper and further away with every tick.
  slowTick: (beat: number) =>
    real(
      beat % 2 === 0 ? "clock-tick" : "clock-tock",
      Math.max(0.25, 0.7 - beat * 0.05),
      () => tone(900 - beat * 40, 500, 0.06, 0.06, "triangle"),
      0,
      Math.max(0.42, 0.75 - beat * 0.04),
    ),
  // A rubber stamp hitting paper.
  stamp: () => {
    tone(150, 60, 0.12, 0.55);
    noise(0.07, 0.4, 1400);
  },
  // The phone hitting the ground, under the sound of breaking glass.
  phoneDrop: () => {
    tone(90, 34, 0.45, 0.55);
    noise(0.2, 0.25, 260);
  },
  // A text message arrives.
  message: () =>
    real(
      "message",
      0.45,
      () => {
        tone(1318, 1318, 0.12, 0.09, "sine");
        tone(1760, 1760, 0.18, 0.08, "sine", 0.11);
      },
      0,
    ),
  // A news alert: one soft chime.
  news: () => {
    tone(880, 880, 0.5, 0.07, "triangle");
    tone(1320, 1320, 0.4, 0.03, "sine");
  },
  // One ring of an incoming call: a fast warble, twice.
  ring: () => {
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 8; j++) {
        tone(j % 2 ? 960 : 1200, j % 2 ? 960 : 1200, 0.05, 0.06, "sine", i * 0.6 + j * 0.05);
      }
    }
  },
  // The low battery warning: one low beep.
  battery: () => tone(660, 520, 0.25, 0.08, "triangle"),

  // Survival: a soft, late chord.
  win: () =>
    real(
      "win",
      0.55,
      () =>
        [196, 293.66, 392, 493.88].forEach((frequency, i) =>
          tone(frequency, frequency, 2.4, 0.13, "triangle", i * 0.18),
        ),
      0,
    ),
};
