import { addDays, todayISO, weekday } from "./dates";

/** The week the review is about: Monday shows last week (complete); other days show this week so far. */
export function reviewWeek(today = todayISO()) {
  const wd = weekday(today); // 0 = Sunday
  const monday = addDays(today, -((wd + 6) % 7));
  if (wd === 1) return { start: addDays(monday, -7), end: addDays(monday, -1), last: true };
  return { start: monday, end: today, last: false };
}

/** The Home card shows on Saturday, Sunday and Monday until the review is opened. */
export function reviewDue(today = todayISO()) {
  const wd = weekday(today);
  if (![6, 0, 1].includes(wd)) return false;
  try { return localStorage.getItem("mlp-review-" + reviewWeek(today).start) !== "1"; } catch { return false; }
}
export function markReviewed(start: string) {
  try { localStorage.setItem("mlp-review-" + start, "1"); } catch {}
}
