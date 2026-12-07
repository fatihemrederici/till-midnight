// The picture of a death that a player can share: the moment behind broken glass, the stopped
// clock, the name of the death and a dare to the next player. It is drawn in the browser.
import { crackGeometry } from "../components/Glass";
import type { Language } from "../game/types";
import { DEATH, GAME_TITLE, UI } from "../i18n/ui";

// Portrait, the size most apps show without cropping.
const WIDTH = 1080;
const HEIGHT = 1350;
const MARGIN = 72;
const RED = "#e3321f";
const PAPER = "#ecdfc6";

export type DeathPicture = {
  photo: string;
  seed: number;
  // "10:00:16"
  time: string;
  title: string;
  text: string;
  language: Language;
};

// Loads an image from the game's own folder.
function load(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

// Breaks a text into lines that fit, at most max lines; the last one ends with "…" if cut.
export function wrap(
  measure: (text: string) => number,
  text: string,
  width: number,
  max: number,
): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (measure(next) <= width || !line) {
      line = next;
      continue;
    }
    lines.push(line);
    line = word;
    if (lines.length === max) break;
  }
  if (lines.length < max && line) lines.push(line);
  else if (line && lines.length === max) {
    let last = lines[max - 1];
    while (last && measure(`${last}…`) > width) last = last.slice(0, last.lastIndexOf(" "));
    lines[max - 1] = `${last}…`;
  }
  return lines;
}

// Draws the picture.
export async function drawDeath(picture: DeathPicture): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d")!;
  await Promise.all([
    document.fonts.load('900 200px "Big Shoulders Display"'),
    document.fonts.load('400 34px "Literata"'),
    document.fonts.load('italic 400 40px "Literata"'),
    document.fonts.load('700 26px "Courier Prime"'),
  ]).catch(() => undefined);

  // The photo, cropped to fill, dark and red.
  context.fillStyle = "#0b0605";
  context.fillRect(0, 0, WIDTH, HEIGHT);
  try {
    const image = await load(picture.photo);
    const scale = Math.max(WIDTH / image.width, HEIGHT / image.height);
    const w = image.width * scale;
    const h = image.height * scale;
    context.globalAlpha = 0.7;
    context.drawImage(image, (WIDTH - w) / 2, (HEIGHT - h) / 2, w, h);
    context.globalAlpha = 1;
  } catch {
    // Without the photo the picture is still complete.
  }
  context.globalCompositeOperation = "multiply";
  context.fillStyle = "rgba(150, 20, 10, 0.55)";
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.globalCompositeOperation = "source-over";
  const shade = context.createLinearGradient(0, 0, 0, HEIGHT);
  shade.addColorStop(0, "rgba(8, 4, 3, 0.6)");
  shade.addColorStop(0.3, "rgba(8, 4, 3, 0.1)");
  shade.addColorStop(0.55, "rgba(8, 4, 3, 0.75)");
  shade.addColorStop(1, "rgba(8, 4, 3, 0.97)");
  context.fillStyle = shade;
  context.fillRect(0, 0, WIDTH, HEIGHT);

  // The broken glass, the same crack as on the screen, in the upper part.
  const crack = crackGeometry(picture.seed, WIDTH, HEIGHT * 0.62);
  for (const shard of crack.shards) {
    context.fillStyle =
      shard.light >= 0 ? `rgba(255,255,255,${shard.light})` : `rgba(0,0,0,${-shard.light})`;
    context.beginPath();
    shard.points.forEach(([x, y], i) => (i ? context.lineTo(x, y) : context.moveTo(x, y)));
    context.closePath();
    context.fill();
  }
  context.lineJoin = "round";
  for (const [color, extra, dx, dy] of [
    ["rgba(0,0,0,0.6)", 1.6, 1, 1.3],
    ["rgba(255,255,255,0.9)", 0, 0, 0],
  ] as const) {
    context.strokeStyle = color;
    for (const line of crack.lines) {
      context.lineWidth = line.width * 1.5 + extra;
      context.beginPath();
      line.points.forEach(([x, y], i) =>
        i ? context.lineTo(x + dx, y + dy) : context.moveTo(x + dx, y + dy),
      );
      context.stroke();
    }
  }

  // The words, from the bottom up.
  const { language } = picture;
  context.textBaseline = "alphabetic";
  context.textAlign = "left";
  let y = HEIGHT - MARGIN;
  context.font = '700 26px "Courier Prime", monospace';
  context.fillStyle = "rgba(236, 223, 198, 0.6)";
  context.fillText(window.location.host, MARGIN, y);
  y -= 64;
  context.font = 'italic 400 42px "Literata", Georgia, serif';
  context.fillStyle = "#f2b440";
  context.fillText(DEATH.dare[language], MARGIN, y);
  y -= 70;
  context.font = '400 32px "Literata", Georgia, serif';
  context.fillStyle = "rgba(236, 223, 198, 0.9)";
  const text = wrap((line) => context.measureText(line).width, picture.text, WIDTH - MARGIN * 2, 4);
  for (const line of [...text].reverse()) {
    context.fillText(line, MARGIN, y);
    y -= 46;
  }
  y -= 24;
  context.font = '900 96px "Big Shoulders Display", Impact, sans-serif';
  context.fillStyle = PAPER;
  const title = wrap(
    (line) => context.measureText(line).width,
    picture.title,
    WIDTH - MARGIN * 2,
    2,
  );
  for (const line of [...title].reverse()) {
    context.fillText(line, MARGIN, y);
    y -= 96;
  }
  y -= 20;
  context.font = '700 28px "Courier Prime", monospace';
  context.fillStyle = "rgba(236, 223, 198, 0.75)";
  context.fillText(UI.timeOfDeath[language], MARGIN + 6, y);
  y -= 40;
  // The stopped clock, glowing red.
  const [hours, minutes, seconds] = picture.time.split(":");
  context.shadowColor = "rgba(227, 50, 31, 0.8)";
  context.shadowBlur = 40;
  context.fillStyle = RED;
  context.font = '900 230px "Big Shoulders Display", Impact, sans-serif';
  const clock = `${hours}:${minutes}`;
  context.fillText(clock, MARGIN, y);
  const after = MARGIN + context.measureText(clock).width + 8;
  context.font = '900 120px "Big Shoulders Display", Impact, sans-serif';
  context.fillText(`:${seconds}`, after, y);
  context.shadowBlur = 0;

  // The name of the game at the top.
  context.font = '900 46px "Big Shoulders Display", Impact, sans-serif';
  context.fillStyle = PAPER;
  context.fillText(GAME_TITLE, MARGIN, MARGIN + 30);
  return canvas;
}

// Shares the picture. On a phone the share sheet opens; elsewhere the picture is saved and the
// link copied.
export async function shareDeath(picture: DeathPicture): Promise<"shared" | "saved" | "failed"> {
  const canvas = await drawDeath(picture);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) return "failed";
  const file = new File([blob], "till-midnight.png", { type: "image/png" });
  const url = window.location.origin;
  const text = DEATH.shareText[picture.language]
    .replace("{time}", picture.time.slice(0, 5))
    .replace("{title}", picture.title);
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text: `${text} ${url}` });
      return "shared";
    } catch {
      // Closed without sharing.
      return "failed";
    }
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = file.name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 4000);
  await navigator.clipboard?.writeText(`${text} ${url}`).catch(() => undefined);
  return "saved";
}
