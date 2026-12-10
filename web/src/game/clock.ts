// The game's time maths.

// Midnight in minutes. Every chapter ends here.
const MIDNIGHT = 24 * 60;

// Turns "14:30" into minutes.
export function toMinutes(time: string): number {
  // Split hours and minutes.
  const [hours, minutes] = time.split(":").map(Number);
  // Total minutes.
  return hours * 60 + minutes;
}

// Turns minutes into the "08:14" format.
export function formatMinutes(total: number): string {
  // Hours and minutes, with a leading zero when needed.
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

// Daylight: the background changes with the time.
export type Phase = "morning" | "noon" | "afternoon" | "night" | "late";

// Which light the time falls into.
export function dayPhase(time: string): Phase {
  const minutes = toMinutes(time);
  // Morning: until 10:00.
  if (minutes < 10 * 60) return "morning";
  // Noon: until 15:00.
  if (minutes < 15 * 60) return "noon";
  // Late afternoon: until 19:00.
  if (minutes < 19 * 60) return "afternoon";
  // Night: until 23:00; after that, the last hour.
  return minutes < 23 * 60 ? "night" : "late";
}

// Turns the time into the chapter's progress: 0 is the chapter's start time, 1 is midnight.
export function dayProgress(time: string, start: string): number {
  // Share passed since the start.
  const progress = (toMinutes(time) - toMinutes(start)) / (MIDNIGHT - toMinutes(start));
  // Keep it between 0 and 1.
  return Math.max(0, Math.min(1, progress));
}
