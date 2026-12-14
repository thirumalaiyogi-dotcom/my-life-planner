/**
 * Badges and grades for Health & growth, worked out from the saved daily logs
 * (health_logs, growth_logs) and the person's own daily goals. Nothing new is stored.
 */
import { addDays } from "@/lib/dates";
import { mondayOf } from "@/lib/habitStats";
import { METRICS, type Metric } from "@/lib/trackers";

export type DayLog = { log_date: string } & Record<string, unknown>;
export type Area = "health" | "growth";

/* ───────── Grades ───────── */
export type GradeKey = "bronze" | "silver" | "gold" | "platinum" | "diamond";
export const GRADES: { key: GradeKey; label: string; min: number; emoji: string; from: string; to: string; ink: string }[] = [
  { key: "bronze", label: "Bronze", min: 0, emoji: "🥉", from: "#e3a77a", to: "#9c5a2e", ink: "#7a4421" },
  { key: "silver", label: "Silver", min: 40, emoji: "🥈", from: "#eef0f4", to: "#9aa1ad", ink: "#5b6270" },
  { key: "gold", label: "Gold", min: 60, emoji: "🥇", from: "#ffe08a", to: "#d49b12", ink: "#8a6100" },
  { key: "platinum", label: "Platinum", min: 80, emoji: "💠", from: "#e6f4f6", to: "#7fb3c0", ink: "#2f6b78" },
  { key: "diamond", label: "Diamond", min: 95, emoji: "💎", from: "#dbe9ff", to: "#7c8cff", ink: "#3d47c4" },
];
export function gradeOf(pct: number) {
  return [...GRADES].reverse().find((g) => pct >= g.min) ?? GRADES[0];
}
export function nextGrade(pct: number) {
  return GRADES.find((g) => g.min > pct) ?? null;
}

const val = (row: DayLog | undefined, field: string) => Number(row?.[field] ?? 0) || 0;
const wrote = (row: DayLog | undefined) => String(row?.gratitude ?? "").trim().length > 0;

/** How much of one day's goals were reached in an area (0–1). Each goal counts up to 100%. */
function dayScore(area: Area, h: DayLog | undefined, g: DayLog | undefined, goal: (m: Metric) => number) {
  const ms = METRICS.filter((m) => m.table === (area === "health" ? "health_logs" : "growth_logs"));
  const row = area === "health" ? h : g;
  const parts = ms.map((m) => Math.min(1, val(row, m.field) / goal(m)));
  if (area === "growth") parts.push(wrote(g) ? 1 : 0); // the gratitude note counts as one growth goal
  return parts.reduce((a, x) => a + x, 0) / parts.length;
}

/** Average daily score (%) for an area between two dates. Days before the first log are not counted. */
export function areaPct(area: Area, from: string, to: string, first: string | null, hBy: Map<string, DayLog>, gBy: Map<string, DayLog>, goal: (m: Metric) => number) {
  if (!first) return null;
  const start = from < first ? first : from;
  if (start > to) return null;
  let sum = 0, n = 0;
  for (let d = start; d <= to; d = addDays(d, 1)) { sum += dayScore(area, hBy.get(d), gBy.get(d), goal); n++; }
  return n ? Math.round((sum / n) * 100) : null;
}

/* ───────── Badges ───────── */
export type Badge = {
  key: string; area: Area; label: string; emoji: string; how: string; unit: string;
  levels: [number, number, number];
  count: (c: Ctx) => number;
};
type Ctx = { days: string[]; h: Map<string, DayLog>; g: Map<string, DayLog>; goal: (m: Metric) => number };

const metric = (key: string) => METRICS.find((m) => m.key === key)!;
const goalDays = (key: string) => (c: Ctx) => {
  const m = metric(key);
  const by = m.table === "health_logs" ? c.h : c.g;
  return c.days.filter((d) => val(by.get(d), m.field) >= c.goal(m)).length;
};
const anyGoal = (c: Ctx, d: string) => METRICS.some((m) => val((m.table === "health_logs" ? c.h : c.g).get(d), m.field) >= c.goal(m));
/** Longest run of days in a row with at least one Health & growth goal reached. */
function bestRun(c: Ctx) {
  let best = 0, run = 0, prev = "";
  for (const d of c.days) {
    if (!anyGoal(c, d)) { run = 0; prev = d; continue; }
    run = prev && addDays(prev, 1) === d && run > 0 ? run + 1 : 1;
    best = Math.max(best, run); prev = d;
  }
  return best;
}

export const BADGES: Badge[] = [
  { key: "water", area: "health", label: "Hydration Star", emoji: "💧", how: "Days you reached your water goal", unit: "days", levels: [7, 30, 100], count: goalDays("water") },
  { key: "steps", area: "health", label: "Step Master", emoji: "👟", how: "Days you reached your walking goal", unit: "days", levels: [7, 30, 100], count: goalDays("steps") },
  { key: "sleep", area: "health", label: "Sleep Champion", emoji: "🌙", how: "Nights you slept your goal hours", unit: "days", levels: [7, 30, 100], count: goalDays("sleep") },
  { key: "fitness", area: "health", label: "Fitness Hero", emoji: "💪", how: "Days you reached your workout goal", unit: "days", levels: [7, 30, 100], count: goalDays("workout") },
  { key: "mind", area: "health", label: "Mindfulness", emoji: "🧘", how: "Days you reached your meditation goal", unit: "days", levels: [7, 30, 100], count: goalDays("meditation") },
  { key: "meals", area: "health", label: "Healthy Eater", emoji: "🥗", how: "Days you ate your healthy meals goal", unit: "days", levels: [7, 30, 100], count: goalDays("meals") },
  { key: "books", area: "growth", label: "Book Lover", emoji: "📚", how: "Pages read in total", unit: "pages", levels: [100, 500, 2000],
    count: (c) => c.days.reduce((a, d) => a + val(c.g.get(d), "reading_pages"), 0) },
  { key: "learn", area: "growth", label: "Knowledge Star", emoji: "🎓", how: "Days you reached your learning goal", unit: "days", levels: [7, 30, 100], count: goalDays("learning") },
  { key: "skill", area: "growth", label: "Skill Master", emoji: "🎯", how: "Days you reached your skill practice goal", unit: "days", levels: [7, 30, 100], count: goalDays("skill") },
  { key: "grateful", area: "growth", label: "Grateful Heart", emoji: "💖", how: "Days you wrote in your gratitude journal", unit: "days", levels: [7, 30, 100],
    count: (c) => c.days.filter((d) => wrote(c.g.get(d))).length },
  { key: "streak", area: "growth", label: "Consistency Star", emoji: "⭐", how: "Most days in a row with at least one goal reached", unit: "days in a row", levels: [7, 21, 60], count: bestRun },
  { key: "legend", area: "growth", label: "Growth Legend", emoji: "👑", how: "Days you reached all your reading, learning and skill goals", unit: "days", levels: [5, 20, 50],
    count: (c) => c.days.filter((d) => ["reading", "learning", "skill"].every((k) => val(c.g.get(d), metric(k).field) >= c.goal(metric(k)))).length },
];

/** Medal metal for each badge level (0 = locked). */
export const LEVELS = ["Locked", "Bronze", "Silver", "Gold"] as const;
export const LEVEL_METAL = [null, GRADES[0], GRADES[1], GRADES[2]] as const;

export type BadgeState = { badge: Badge; count: number; level: 0 | 1 | 2 | 3; next: number | null; pct: number };

export function badgeStates(health: DayLog[], growth: DayLog[], goal: (m: Metric) => number, today: string): BadgeState[] {
  const h = new Map(health.map((r) => [r.log_date, r]));
  const g = new Map(growth.map((r) => [r.log_date, r]));
  const days = [...new Set([...h.keys(), ...g.keys()])].filter((d) => d <= today).sort();
  const c: Ctx = { days, h, g, goal };
  return BADGES.map((badge) => {
    const count = badge.count(c);
    const level = badge.levels.filter((x) => count >= x).length as 0 | 1 | 2 | 3;
    const next: number | null = level < 3 ? (badge.levels as number[])[level] : null;
    const prev = level > 0 ? (badge.levels as number[])[level - 1] : 0;
    const pct = next ? Math.max(0, Math.min(100, ((count - prev) / (next - prev)) * 100)) : 100;
    return { badge, count, level, next, pct };
  });
}

/** This week (Monday to today) and this month (1st to today), per area. */
export function periodGrades(health: DayLog[], growth: DayLog[], goal: (m: Metric) => number, today: string) {
  const hBy = new Map(health.map((r) => [r.log_date, r]));
  const gBy = new Map(growth.map((r) => [r.log_date, r]));
  const first = [...hBy.keys(), ...gBy.keys()].sort()[0] ?? null;
  const week = mondayOf(today), month = today.slice(0, 8) + "01";
  const pct = (area: Area, from: string) => areaPct(area, from, today, first, hBy, gBy, goal);
  return {
    week: { health: pct("health", week), growth: pct("growth", week) },
    month: { health: pct("health", month), growth: pct("growth", month) },
  };
}
