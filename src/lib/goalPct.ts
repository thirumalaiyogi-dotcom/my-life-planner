import type { Goal } from "./types";

/** How far a goal is, 0–100: counted goals use done/target, the rest their % slider. */
export function goalPct(g: Goal): number {
  if (g.target) return Math.max(0, Math.min(100, Math.round(((g.done ?? 0) / g.target) * 100)));
  return Math.max(0, Math.min(100, g.progress));
}
