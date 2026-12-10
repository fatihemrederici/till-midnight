// A picture of the play screen as it is now, painted on the broken glass.
// Browsers do not let a page photograph itself, so the screen is drawn again: the card's photo,
// its darkening, and every piece of text at its real place, size, font and colour.

// The parts of the screen that are drawn, in order.
const TEXTS = [
  ".play .time",
  ".play .meter-name",
  ".card.live .recap",
  ".card.live .who",
  ".card.live .text",
  ".play .pick",
];

// Draws an image like CSS object-fit: cover, in the box it fills on screen right now
// (the photo drifts slowly, so its box is a little larger than the screen and moves).
function cover(context: CanvasRenderingContext2D, image: HTMLImageElement) {
  const box = image.getBoundingClientRect();
  const scale = Math.max(box.width / image.naturalWidth, box.height / image.naturalHeight);
  const w = image.naturalWidth * scale;
  const h = image.naturalHeight * scale;
  context.drawImage(image, box.left + (box.width - w) / 2, box.top + (box.height - h) / 2, w, h);
}

// Writes the text of an element inside its box, line by line, as the browser broke it.
function writeText(context: CanvasRenderingContext2D, element: Element) {
  const style = getComputedStyle(element);
  const box = element.getBoundingClientRect();
  if (!box.width || style.visibility === "hidden" || style.display === "none") return;
  const text = (element.textContent ?? "").replace(/\s+/g, " ").trim();
  if (!text) return;
  context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  context.fillStyle = style.color;
  context.textBaseline = "top";
  context.shadowColor = "rgba(0, 0, 0, 0.6)";
  context.shadowBlur = 8;
  const size = parseFloat(style.fontSize);
  const lineHeight = parseFloat(style.lineHeight) || size * 1.3;
  const padLeft = parseFloat(style.paddingLeft) || 0;
  const padTop = parseFloat(style.paddingTop) || 0;
  const width = box.width - padLeft - (parseFloat(style.paddingRight) || 0);
  const right = style.textAlign === "right" || style.textAlign === "end";
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (context.measureText(next).width > width && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  // A button: its outline, and its words in the middle of it.
  const isButton = element.matches(".pick");
  if (isButton) {
    context.shadowBlur = 0;
    context.strokeStyle = style.borderTopColor;
    context.lineWidth = parseFloat(style.borderTopWidth) || 1;
    context.beginPath();
    context.roundRect(
      box.left,
      box.top,
      box.width,
      box.height,
      parseFloat(style.borderTopLeftRadius) || 0,
    );
    context.stroke();
  }
  const top = isButton ? box.top + (box.height - lines.length * lineHeight) / 2 : box.top + padTop;
  lines.forEach((text, i) => {
    const x = right
      ? box.right - (parseFloat(style.paddingRight) || 0) - context.measureText(text).width
      : box.left + padLeft;
    context.fillText(text, x, top + i * lineHeight + (lineHeight - size) / 2);
  });
  context.shadowBlur = 0;
}

// The play screen, drawn on a canvas the size of the window.
export function drawScreen(): HTMLCanvasElement {
  // The card may still be gliding back from the last swipe: measure it where it rests.
  const card = document.querySelector<HTMLElement>(".card.live");
  if (card) {
    card.style.transition = "none";
    card.style.transform = "none";
  }
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = window.innerWidth;
  const height = window.innerHeight;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const context = canvas.getContext("2d")!;
  context.scale(ratio, ratio);
  context.fillStyle = "#0d0907";
  context.fillRect(0, 0, width, height);
  const photo = document.querySelector<HTMLImageElement>(".card.live .fill img");
  if (photo?.complete && photo.naturalWidth) cover(context, photo);
  // The same darkening as the card: at the top for the clock, and where the text is.
  const desktop = window.matchMedia("(min-width: 900px) and (min-aspect-ratio: 1/1)").matches;
  const top = context.createLinearGradient(0, 0, 0, height);
  top.addColorStop(0, "rgba(8, 6, 5, 0.7)");
  top.addColorStop(0.24, "rgba(8, 6, 5, 0)");
  context.fillStyle = top;
  context.fillRect(0, 0, width, height);
  const shade = desktop
    ? context.createLinearGradient(0, 0, width, 0)
    : context.createLinearGradient(0, 0, 0, height);
  if (desktop) {
    shade.addColorStop(0, "rgba(10, 7, 5, 0.94)");
    shade.addColorStop(0.3, "rgba(10, 7, 5, 0.78)");
    shade.addColorStop(0.62, "rgba(10, 7, 5, 0)");
  } else {
    shade.addColorStop(0.38, "rgba(10, 7, 5, 0)");
    shade.addColorStop(0.62, "rgba(10, 7, 5, 0.82)");
    shade.addColorStop(1, "rgba(10, 7, 5, 0.97)");
  }
  context.fillStyle = shade;
  context.fillRect(0, 0, width, height);
  for (const selector of TEXTS)
    document.querySelectorAll(selector).forEach((element) => writeText(context, element));
  return canvas;
}
