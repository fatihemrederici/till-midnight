import { noise, tone } from "./synth";

// One-shot sounds in the game.
export const sfx = {
  // A swish as the card flies.
  swipe: () => noise(0.18, 0.22, 2400, "bandpass"),
  // A small tick when the swipe crosses the decision line.
  snap: () => tone(1100, 700, 0.03, 0.05, "square"),
  // The clock moving on.
  tick: () => {
    tone(1800, 1200, 0.025, 0.06, "square");
    tone(1400, 900, 0.025, 0.05, "square", 0.14);
  },
  // A low hit when a meter drops.
  thud: () => {
    tone(90, 40, 0.22, 0.4);
    noise(0.08, 0.1, 500);
  },
  // A soft breath when a meter rises.
  relief: () => tone(330, 440, 0.25, 0.05, "triangle"),
  // A hidden trap was set: a distant creak you cannot place.
  trap: () => {
    tone(210, 150, 0.6, 0.035, "triangle");
    noise(0.4, 0.025, 380, "bandpass");
  },
  // TV static.
  static: () => noise(0.22, 0.09, 4200, "highpass"),
  // The last hour: one distant bell.
  bell: () => {
    tone(220, 218, 3, 0.16);
    tone(441, 438, 2.2, 0.06);
    tone(663, 660, 1.4, 0.035, "triangle");
  },
  // Each image in the vision: a hit and a crackle.
  flash: () => {
    tone(70, 30, 0.5, 0.5);
    noise(0.35, 0.22, 3000, "highpass");
  },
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
  crash: () => {
    noise(1.2, 0.5, 1800, "highpass");
    noise(1.6, 0.5, 300);
    tone(120, 25, 1.4, 0.6, "sawtooth");
  },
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
  // A narrow escape: the floor drops away, then a thin ringing, like after a near crash.
  nearMiss: () => {
    tone(70, 26, 1.1, 0.75);
    noise(0.5, 0.32, 700);
    noise(0.9, 0.12, 2600, "bandpass", true);
    tone(4300, 4280, 2.2, 0.022);
  },
  // A wall clock in a quiet room: tick and tock. hurry: louder and sharper, the last seconds.
  clockTick: (tick: boolean, hurry: boolean) => {
    const pitch = tick ? 1650 : 1250;
    tone(pitch, pitch * 0.6, 0.035, hurry ? 0.16 : 0.09, "triangle");
    noise(0.03, hurry ? 0.12 : 0.06, tick ? 3200 : 2400, "bandpass");
  },
  // Time is up: a short, dull drop.
  timeUp: () => {
    tone(180, 45, 0.35, 0.5, "sawtooth");
    noise(0.2, 0.25, 600);
  },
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
  // A text message arrives: two short, bright notes.
  message: () => {
    tone(1318, 1318, 0.12, 0.09, "sine");
    tone(1760, 1760, 0.18, 0.08, "sine", 0.11);
  },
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
    [196, 293.66, 392, 493.88].forEach((frequency, i) =>
      tone(frequency, frequency, 2.4, 0.13, "triangle", i * 0.18),
    ),
};
