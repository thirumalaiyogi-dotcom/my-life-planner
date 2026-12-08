/** Small vibration feedback (Android phones; iPhone browsers ignore it). Respects "reduce motion". */
const PATTERNS = { tap: 8, success: [12, 40, 24], warn: [30, 60, 30], select: 5 } as const;

export function haptic(kind: keyof typeof PATTERNS = "tap") {
  try {
    if (typeof window === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    navigator.vibrate?.(PATTERNS[kind] as number | number[]);
  } catch {}
}
