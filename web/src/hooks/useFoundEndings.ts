import { useCallback, useEffect, useState } from "react";
import { readValue, writeValue } from "../data/storage";

// Reads a chapter's saved endings.
export function readFound(storyId: string): string[] {
  try {
    // In the old version the first chapter was saved under "found"; keep that progress.
    const legacy = storyId === "first-day" ? readValue("found") : null;
    // Otherwise an empty list.
    return JSON.parse(readValue(`found.${storyId}`) ?? legacy ?? "[]");
  } catch {
    // If the save is broken, start from zero.
    return [];
  }
}

// Endings the player found in a chapter. Remembered even after the page closes.
export function useFoundEndings(storyId: string) {
  // Endings found.
  const [found, setFound] = useState<string[]>(() => readFound(storyId));

  // When the chapter changes, read its save.
  useEffect(() => setFound(readFound(storyId)), [storyId]);

  // Adds a newly found ending.
  const addFound = useCallback(
    (endingId: string) => {
      setFound((current) => {
        // If it is already there, nothing changes.
        if (current.includes(endingId)) return current;
        // Add it to the list and save.
        const updated = [...current, endingId];
        writeValue(`found.${storyId}`, JSON.stringify(updated));
        return updated;
      });
    },
    [storyId],
  );

  // Return the list and the add function.
  return { found, addFound };
}
