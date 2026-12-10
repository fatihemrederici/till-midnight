// Browser storage can throw in private mode. Every read and write lives here so the game is not affected.

// Prefix of every key.
const PREFIX = "till-midnight.";

// Reads a value. null if missing or if storage does not work.
export function readValue(key: string): string | null {
  try {
    // Read the value.
    return localStorage.getItem(PREFIX + key);
  } catch {
    // No storage.
    return null;
  }
}

// Writes a value. If it cannot be written, the value only lasts this session.
export function writeValue(key: string, value: string): void {
  try {
    // Write the value.
    localStorage.setItem(PREFIX + key, value);
  } catch {
    // The game works without storage too.
  }
}
