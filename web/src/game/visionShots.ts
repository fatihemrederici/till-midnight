// How each chapter's opening vision is cut, like a short film. Every line of the vision is a shot
// with a role, and the role decides its length, how it arrives, and how its sound comes in:
//   calm      an ordinary moment. Fades in from black; its sound grows in slowly.
//   tension   something is wrong. A short dip to black; its sound arrives before the picture.
//   chaos     the disaster. A hard cut, a white flash, the screen shakes; the loudest moment.
//   after     what is left. A hard cut into a slow, drained picture; everything sounds muffled.
//   end       the last line. One second of black silence first, then the red frame and the boom.
export type ShotRole = "calm" | "tension" | "chaos" | "after" | "end";

export const SHOTS: Record<string, ShotRole[]> = {
  "first-day": ["calm", "tension", "chaos", "after", "end"],
  "last-flight": ["calm", "tension", "tension", "chaos", "end"],
  "new-years-eve": ["calm", "calm", "tension", "chaos", "end"],
};

// How long each role stays on screen, at least (ms). Long lines stay longer, to be read.
// A whole vision lasts about 15 seconds.
export const SHOT_MS: Record<ShotRole, number> = {
  calm: 3000,
  tension: 2700,
  chaos: 2800,
  after: 2800,
  end: 3000,
};
// The black silence before the last line.
export const SILENCE_MS = 800;
// How early a shot's sound starts before its picture, so the ear is pulled into the next shot.
export const PRELAP_MS: Record<ShotRole, number> = {
  calm: 0,
  tension: 500,
  chaos: 0,
  after: 0,
  end: 0,
};

// Shots that are short films instead of photos (vision-1.mp4 and so on), counted from 0.
// Each one is cut to its shot's length; the photo of the same shot shows until it plays.
// None yet: the moving shots tried for The First Day were taken out in favour of the photos.
export const VIDEO_SHOTS: Record<string, number[]> = {};
export function hasVideo(storyId: string, shot: number): boolean {
  return VIDEO_SHOTS[storyId]?.includes(shot) ?? false;
}
// A chapter whose vision is filmed is heard only through its films: their own recorded sound,
// in public/audio/sfx/vision-<code>-<shot>.mp3. No hits, no boom, no drone.
export function isFilmed(storyId: string): boolean {
  return storyId in VIDEO_SHOTS;
}

// The roles of a chapter's vision. A chapter without a plan gets calm shots and a red end.
export function shotsOf(storyId: string, count: number): ShotRole[] {
  const plan = SHOTS[storyId];
  if (plan && plan.length === count) return plan;
  return Array.from({ length: count }, (_, i) => (i === count - 1 ? "end" : "calm"));
}
