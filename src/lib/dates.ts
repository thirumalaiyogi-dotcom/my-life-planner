import { isFrozen } from "./freeze";
import { getLang, locale, t } from "./t";

/** Local calendar date as YYYY-MM-DD (not UTC, so "today" matches the user's clock). */
export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return toISODate(new Date(y, m - 1, d + n));
}

export function formatLong(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" });
}

/** Consecutive done days ending today, or ending yesterday if today is not done yet. */
export function currentStreak(doneDates: Set<string>, today: string): number {
  let day = doneDates.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (doneDates.has(day)) {
    streak++;
    day = addDays(day, -1);
  }
  return streak;
}

export function longestStreak(doneDates: Set<string>): number {
  let best = 0;
  for (const d of doneDates) {
    if (doneDates.has(addDays(d, -1))) continue;
    let len = 1;
    let cur = addDays(d, 1);
    while (doneDates.has(cur)) {
      len++;
      cur = addDays(cur, 1);
    }
    best = Math.max(best, len);
  }
  return best;
}

export function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return t("Good morning");
  if (h < 17) return t("Good afternoon");
  return t("Good evening");
}

/** Day of week for an ISO date (0 = Sunday … 6 = Saturday). */
export function weekday(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).getDay();
}

/** Short weekday names in the current language, Sunday first. */
export function weekdayNames(): string[] {
  return getLang() === "ta" ? ["ஞா", "தி", "செ", "பு", "வி", "வெ", "ச"] : ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
}

/** Is a habit planned for this date? (no days set = every day) */
export function isDue(days: number[] | null | undefined, iso: string): boolean {
  if (isFrozen(iso)) return false;
  return !days || days.length === 0 || days.includes(weekday(iso));
}

/**
 * Streak with "never miss twice": days the habit is not planned for are skipped, one missed
 * planned day is forgiven, two missed planned days in a row end the streak. Today counts as
 * soon as it is done and never breaks it while the day is still going.
 */
export function currentStreakOn(doneDates: Set<string>, today: string, days?: number[] | null): number {
  let day = today;
  let streak = 0;
  let missed = 0;
  for (let i = 0; i < 800; i++, day = addDays(day, -1)) {
    if (doneDates.has(day)) { streak++; missed = 0; continue; }
    if (day === today || !isDue(days, day)) continue;
    if (++missed >= 2) break;
  }
  return streak;
}

export function longestStreakOn(doneDates: Set<string>, days?: number[] | null): number {
  const sorted = [...doneDates].sort();
  if (!sorted.length) return 0;
  let best = 0, run = 0, missed = 0;
  for (let d = sorted[0]; d <= sorted[sorted.length - 1]; d = addDays(d, 1)) {
    if (doneDates.has(d)) { run++; missed = 0; }
    else if (isDue(days, d) && ++missed >= 2) { run = 0; missed = 0; }
    best = Math.max(best, run);
  }
  return best;
}

/** True when the last planned day before today was missed (and today is not done yet). */
export function missedLast(doneDates: Set<string>, today: string, days?: number[] | null): boolean {
  if (doneDates.has(today)) return false;
  let d = addDays(today, -1);
  for (let i = 0; i < 7 && !isDue(days, d); i++) d = addDays(d, -1);
  // Only nudge habits that were going (done the planned day before that).
  let e = addDays(d, -1);
  for (let i = 0; i < 7 && !isDue(days, e); i++) e = addDays(e, -1);
  return !doneDates.has(d) && doneDates.has(e);
}
