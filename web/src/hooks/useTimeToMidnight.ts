// Counts down the real time left until the player's next local midnight, once per second.
import { useEffect, useState } from "react";

// "HH:MM:SS" until the next midnight.
export function timeToMidnight(now: Date): string {
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const total = Math.max(0, Math.floor((midnight.getTime() - now.getTime()) / 1000));
  const parts = [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60];
  return parts.map((part) => String(part).padStart(2, "0")).join(":");
}

export function useTimeToMidnight(): string {
  const [value, setValue] = useState(() => timeToMidnight(new Date()));
  useEffect(() => {
    const timer = setInterval(() => setValue(timeToMidnight(new Date())), 1000);
    return () => clearInterval(timer);
  }, []);
  return value;
}
