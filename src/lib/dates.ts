import { locale, t } from "./t";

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
