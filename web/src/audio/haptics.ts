// Vibrates the phone. Does nothing on devices without support (like iPhone Safari).
export function vibrate(pattern: number | number[]): void {
  try {
    // Vibrate if supported.
    navigator.vibrate?.(pattern);
  } catch {
    // The game works without vibration too.
  }
}
