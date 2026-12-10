import type { RunStats, Side, Story, StorySummary } from "../game/types";
import { readValue, writeValue } from "./storage";

// Demo build (npm run build:demo) has no server: chapters are static files and results stay in the browser.
export const DEMO = import.meta.env.MODE === "demo";

// Makes a random id. Opened over http on a phone, crypto.randomUUID may be missing, so there is a fallback.
export function newId(): string {
  // Use the built-in function if there is one.
  if (crypto.randomUUID) return crypto.randomUUID();
  // Otherwise build a UUID from 16 random bytes.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  // UUID version and variant bits.
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  // Turn the bytes into hex.
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  // Add the dashes.
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

// Player id: made on the first visit and kept.
function playerId(): string {
  // The saved id.
  const saved = readValue("playerId");
  if (saved) return saved;
  // If missing, make a new one and save it.
  const created = newId();
  writeValue("playerId", created);
  return created;
}

// Reads JSON from an address.
async function getJson<T>(path: string): Promise<T> {
  // Send the request.
  const response = await fetch(path);
  // Stop on an error code.
  if (!response.ok) throw new Error(`Server returned ${response.status}`);
  // Turn the JSON into an object.
  return response.json();
}

// Gets the chapter list from the server.
export function fetchChapters(): Promise<StorySummary[]> {
  // Read the list.
  return getJson(DEMO ? "/demo/stories.json" : "/stories");
}

// Gets a whole chapter from the server.
export function fetchStory(id: string): Promise<Story> {
  // Read the chapter.
  return getJson(DEMO ? `/demo/stories/${id}.json` : `/stories/${id}`);
}

// Sends a finished run. The server replays the choices and works out the result itself.
// In the demo there is no server to replay the run, so there are no shared statistics.
export async function submitRun(story: Story, choices: Side[]): Promise<RunStats | null> {
  if (DEMO) return null;
  // Send a POST request.
  const response = await fetch("/runs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    // The Java side expects directions in capitals. A new runId keeps the same game from being counted twice.
    body: JSON.stringify({
      storyId: story.id,
      storyVersion: story.version,
      runId: newId(),
      playerId: playerId(),
      choices: choices.map((side) => side.toUpperCase()),
    }),
  });
  // Stop on an error code.
  if (!response.ok) throw new Error(`Server returned ${response.status}`);
  // Return the stats.
  return (await response.json()).stats;
}
