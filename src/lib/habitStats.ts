import type { Habit } from "./types";
import { addDays, isDue } from "./dates";
import { isFrozen } from "./freeze";

export type DayState = "done" | "missed" | "open" | "rest" | "frozen" | "future" | "before";

/**
 * What a day looks like for one habit:
 * done · missed (a planned day that has passed without a check-in) · open (today, not done yet)
 * rest (not planned that weekday) · future · before (the habit did not exist yet).
 */
export function dayState(h: Habit, done: Set<string>, start: string, iso: string, today: string): DayState {
  if (done.has(iso)) return "done";
  if (iso > today) return "future";
  if (iso < start) return "before";
  if (isFrozen(iso)) return "frozen";
  if (!isDue(h.days, iso)) return "rest";
  return iso === today ? "open" : "missed";
}

/** Completed planned days in a row, strictly (no forgiven day). Today counts once done and never breaks it. */
export function inRow(done: Set<string>, today: string, days?: number[] | null, start = "0000-00-00"): number {
  let n = 0;
  for (let d = today, i = 0; i < 800 && d >= start; i++, d = addDays(d, -1)) {
    if (done.has(d)) { n++; continue; }
    if (d === today || !isDue(days, d)) continue;
    break;
  }
  return n;
}

/** Planned vs completed habit-days between two dates (inclusive, never past today). */
export function rate(habits: Habit[], info: Record<string, { done: Set<string>; start: string }>, from: string, to: string, today: string) {
  let due = 0, ok = 0;
  const end = to < today ? to : today;
  for (let d = from; d <= end; d = addDays(d, 1)) {
    for (const h of habits) {
      const s = info[h.id]; if (!s || d < s.start || !isDue(h.days, d)) continue;
      due++; if (s.done.has(d)) ok++;
    }
  }
  return { due, done: ok, pct: due ? Math.round((ok / due) * 100) : 0 };
}

export function mondayOf(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return addDays(iso, -((new Date(y, m - 1, d).getDay() + 6) % 7));
}
