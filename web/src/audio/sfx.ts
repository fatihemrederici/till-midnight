// Ses üreticileri.
import { noise, tone } from "./synth";

// Oyundaki tek seferlik sesler.
export const sfx = {
  // Kart uçarken hışırtı.
  swipe: () => noise(0.18, 0.22, 2400, "bandpass"),
  // Kaydırma karar eşiğini geçince küçük tık.
  snap: () => tone(1100, 700, 0.03, 0.05, "square"),
  // Saatin ilerlemesi.
  tick: () => {
    tone(1800, 1200, 0.025, 0.06, "square");
    tone(1400, 900, 0.025, 0.05, "square", 0.14);
  },
  // Gösterge düştüğünde alçak darbe.
  thud: () => {
    tone(90, 40, 0.22, 0.4);
    noise(0.08, 0.1, 500);
  },
  // Gösterge yükseldiğinde hafif bir nefes.
  relief: () => tone(330, 440, 0.25, 0.05, "triangle"),
  // Gizli tuzak kuruldu: Uzaktan, ne olduğu belli olmayan bir gıcırtı.
  trap: () => {
    tone(210, 150, 0.6, 0.035, "triangle");
    noise(0.4, 0.025, 380, "bandpass");
  },
  // Televizyon paraziti.
  static: () => noise(0.22, 0.09, 4200, "highpass"),
  // Son saat: Uzaktan tek bir çan.
  bell: () => {
    tone(220, 218, 3, 0.16);
    tone(441, 438, 2.2, 0.06);
    tone(663, 660, 1.4, 0.035, "triangle");
  },
  // Kehanetteki her görüntü: Darbe ve cızırtı.
  flash: () => {
    tone(70, 30, 0.5, 0.5);
    noise(0.35, 0.22, 3000, "highpass");
  },
  // Göz kapanınca: Boğuk, yumuşak bir kapanış.
  lidClose: () => {
    tone(120, 60, 0.18, 0.14);
    noise(0.16, 0.05, 420);
  },
  // Göz irkilerek açılınca: Hızlı bir nefes çekiş.
  gasp: () => noise(0.32, 0.07, 900, "bandpass", true),
  // Göz ağırlaşırken: Yavaş bir nefes veriş.
  exhale: () => noise(1.1, 0.045, 600, "bandpass"),
  // Kehanetin sonu: Cam ve su.
  crash: () => {
    noise(1.2, 0.5, 1800, "highpass");
    noise(1.6, 0.5, 300);
    tone(120, 25, 1.4, 0.6, "sawtooth");
  },
  // Ölüm: Birbirine uyumsuz sesler ve alçak bir düşüş.
  death: () => {
    [233, 247, 311, 370].forEach((frequency) =>
      tone(frequency, frequency / 2.2, 1.5, 0.14, "sawtooth"),
    );
    tone(80, 22, 1.6, 0.7);
    noise(0.5, 0.35, 800);
  },
  // Zincirin her adımı.
  chain: () => tone(160, 90, 0.16, 0.25),
  // Zamanın geri sarılması.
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

  // Kurtuluş: Yumuşak, geç gelen bir akor.
  win: () =>
    [196, 293.66, 392, 493.88].forEach((frequency, i) =>
      tone(frequency, frequency, 2.4, 0.13, "triangle", i * 0.18),
    ),
};
