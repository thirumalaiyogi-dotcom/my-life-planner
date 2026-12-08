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
  return !days || days.length === 0 || days.includes(weekday(iso));
}

/** Streak that skips days the habit is not planned for. */
export function currentStreakOn(doneDates: Set<string>, today: string, days?: number[] | null): number {
  if (!days || days.length === 0 || days.length === 7) return currentStreak(doneDates, today);
  let day = doneDates.has(today) || !isDue(days, today) ? today : addDays(today, -1);
  let streak = 0;
  for (let i = 0; i < 800; i++) {
    if (doneDates.has(day)) streak++;
    else if (isDue(days, day)) break;
    day = addDays(day, -1);
  }
  return streak;
}

export function longestStreakOn(doneDates: Set<string>, days?: number[] | null): number {
  if (!days || days.length === 0 || days.length === 7) return longestStreak(doneDates);
  const sorted = [...doneDates].sort();
  if (!sorted.length) return 0;
  let best = 0, run = 0;
  for (let d = sorted[0]; d <= sorted[sorted.length - 1]; d = addDays(d, 1)) {
    if (doneDates.has(d)) run++;
    else if (isDue(days, d)) run = 0;
    best = Math.max(best, run);
  }
  return best;
}
