"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { createClient } from "@/lib/supabase/client";
import { addDays, isDue, todayISO, toISODate } from "@/lib/dates";
import { CATEGORY_COLORS, inr } from "@/lib/money";
import { Card, DayStepper, LoadingRows, PageHeader, ProgressBar, Segmented } from "@/components/ui";
import { locale, t } from "@/lib/t";
import { cssVar } from "@/lib/theme";
import ProGate from "@/components/ProGate";
import ReportExport from "@/components/ReportExport";
import type { ReportDoc, StoryDoc } from "@/lib/reportExport";

type Mode = "day" | "week" | "month";

function rangeFor(mode: Mode, offset: number) {
  const now = new Date();
  if (mode === "day") {
    const d = toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset));
    return { start: d, end: d, label: new Date(d + "T00:00").toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long", year: "numeric" }) };
  }
  if (mode === "week") {
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7) + offset * 7);
    const start = toISODate(monday);
    const end = addDays(start, 6);
    return { start, end, label: `${monday.getDate()} ${monday.toLocaleDateString(locale(), { month: "short" })} – ${end.slice(8)}/${end.slice(5, 7)}` };
  }
  const first = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
  return { start: toISODate(first), end: toISODate(last), label: first.toLocaleDateString(locale(), { month: "long", year: "numeric" }) };
}

function days(start: string, end: string) {
  const out: string[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) out.push(d);
  return out;
}

type Data = {
  tasks: { title: string; task_date: string; done: boolean; focus_min: number; start_time: string | null }[];
  habits: { id: string; name: string; target: number; days: number[] | null }[];
  logs: { habit_id: string; log_date: string; value: number }[];
  goals: { period: string; progress: number }[];
  health: { log_date: string; water_glasses: number; steps: number; sleep_hours: number; workout_min: number; meditation_min: number }[];
  growth: { reading_pages: number; learning_min: number; skill_min: number; gratitude: string | null }[];
  expenses: { category: string; amount: number }[];
};

export default function ReportsPage() {
  return (
    <>
      <PageHeader title={t("Reports")} back="/progress" />
      <ProGate what={t("Reports")} from="reports"><ReportsBody /></ProGate>
    </>
  );
}

function ReportsBody() {
  const [mode, setMode] = useState<Mode>("day");
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState<Data | null>(null);
  const { start, end, label } = rangeFor(mode, offset);
  const today = todayISO();

  const load = useCallback(async () => {
    const s = createClient();
    const [tk, h, l, g, he, gr, ex] = await Promise.all([
      s.from("tasks").select("title,task_date,done,focus_min,start_time").gte("task_date", start).lte("task_date", end),
      s.from("habits").select("id,name,target,days").eq("archived", false).order("sort"),
      s.from("habit_logs").select("habit_id,log_date,value").gte("log_date", start).lte("log_date", end),
      s.from("goals").select("period,progress"),
      s.from("health_logs").select("log_date,water_glasses,steps,sleep_hours,workout_min,meditation_min").gte("log_date", start).lte("log_date", end),
      s.from("growth_logs").select("reading_pages,learning_min,skill_min,gratitude").gte("log_date", start).lte("log_date", end),
      s.from("expenses").select("category,amount").gte("spent_on", start).lte("spent_on", end),
    ]);
    setData({
      tasks: tk.data ?? [], habits: h.data ?? [], logs: l.data ?? [], goals: g.data ?? [],
      health: (he.data ?? []).map((r) => ({ ...r, sleep_hours: Number(r.sleep_hours) })),
      growth: gr.data ?? [],
      expenses: (ex.data ?? []).map((r) => ({ ...r, amount: Number(r.amount) })),
    });
  }, [start, end]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data load on range change
    load();
  }, [load]);

  const r = useMemo<R | null>(() => {
    if (!data) return null;
    const ds = days(start, end);
    const elapsed = ds.filter((d) => d <= today);
    const chart = ds.map((d) => {
      const dayTasks = data.tasks.filter((x) => x.task_date === d);
      return {
        day: mode === "week" ? new Date(d + "T00:00").toLocaleDateString(locale(), { weekday: "short" }) : String(Number(d.slice(8))),
        Done: dayTasks.filter((x) => x.done).length,
        Pending: dayTasks.filter((x) => !x.done).length,
      };
    });
    const doneTasks = data.tasks.filter((x) => x.done).length;
    const habitRows = data.habits.map((h) => {
      const done = data.logs.filter((lg) => lg.habit_id === h.id && lg.value >= h.target && lg.log_date <= today).length;
      const due = elapsed.filter((d) => isDue(h.days, d)).length;
      return { name: h.name, pct: due ? Math.min(100, Math.round((done / due) * 100)) : 0, done, due };
    }).sort((a, b) => b.pct - a.pct);
    const goalPeriods = ["year", "month", "week", "day"].map((p) => {
      const list = data.goals.filter((g) => g.period === p);
      return { p, total: list.length, done: list.filter((g) => g.progress >= 100).length, avg: list.length ? Math.round(list.reduce((s, g) => s + g.progress, 0) / list.length) : 0 };
    }).filter((x) => x.total > 0);
    const hl = data.health;
    const avg = (f: (x: Data["health"][number]) => number) => (hl.length ? hl.reduce((s, x) => s + f(x), 0) / hl.length : 0);
    const spend = new Map<string, number>();
    data.expenses.forEach((e) => spend.set(e.category, (spend.get(e.category) ?? 0) + e.amount));
    const spendTotal = data.expenses.reduce((s, e) => s + e.amount, 0);
    const kept = habitRows.filter((h) => h.due > 0);
    const habitPct = kept.length ? Math.round(kept.reduce((a, h) => a + h.pct, 0) / kept.length) : null;
    const taskPct = data.tasks.length ? Math.round((doneTasks / data.tasks.length) * 100) : null;
    const parts = [taskPct, habitPct].filter((x): x is number => x != null);
    const score = parts.length ? Math.round(parts.reduce((a, b) => a + b, 0) / parts.length) : 0;
    const top = Math.max(0, ...chart.map((c) => c.Done));
    const best = top > 0 ? chart.findIndex((c) => c.Done === top) : -1;
    return {
      best, habitPct, score,
      taskList: [...data.tasks].sort((a, b) => (a.start_time ?? "99").localeCompare(b.start_time ?? "99")),
      gratitude: data.growth.map((x) => x.gratitude?.trim()).filter(Boolean) as string[],
      chart, doneTasks, totalTasks: data.tasks.length, focus: data.tasks.reduce((s, x) => s + (x.focus_min ?? 0), 0), habitRows, goalPeriods,
      health: { days: hl.length, water: avg((x) => x.water_glasses), steps: avg((x) => x.steps), sleep: avg((x) => x.sleep_hours), workout: hl.reduce((s, x) => s + x.workout_min, 0), meditation: hl.reduce((s, x) => s + x.meditation_min, 0) },
      growth: { pages: data.growth.reduce((s, x) => s + x.reading_pages, 0), learning: data.growth.reduce((s, x) => s + x.learning_min + x.skill_min, 0), gratitude: data.growth.filter((x) => x.gratitude?.trim()).length },
      spend: [...spend.entries()].sort((a, b) => b[1] - a[1]), spendTotal,
    };
  }, [data, start, end, today, mode]);

  return (
    <>
      <div className="mb-3"><Segmented label={t("Reports")} value={mode} onChange={(m) => { setMode(m); setOffset(0); }} options={[["day", t("Daily")], ["week", t("Weekly")], ["month", t("Monthly")]]} /></div>
      <div className="mb-4"><DayStepper label={label} onPrev={() => setOffset((o) => o - 1)} onNext={() => setOffset((o) => o + 1)} nextDisabled={offset >= 0} /></div>

      {!r ? <LoadingRows rows={4} /> : (
        <div className="flex flex-col gap-3">
          <Summary mode={mode} r={r} />
          <ReportExport fileName={`my-life-planner-${mode === "day" ? start : mode === "week" ? "week-" + start : "month-" + start.slice(0, 7)}`}
            build={() => buildDoc(mode, label, r)} buildStory={() => buildStory(mode, start, r)} />
          <Card>
            <div className="flex justify-between items-baseline mb-3">
              <h2 className="card-title">{t("Tasks completed")}</h2>
              <span className="text-sm font-number text-good">
                {t("{a} of {b}", { a: r.doneTasks, b: r.totalTasks })}{r.totalTasks ? ` · ${Math.round((r.doneTasks / r.totalTasks) * 100)}%` : ""}
              </span>
            </div>
            {mode === "day" ? (
              r.taskList.length === 0 ? <p className="text-muted text-sm">{t("No tasks for today")}</p> : (
                <ul className="flex flex-col">
                  {r.taskList.map((x, i) => (
                    <li key={i} className="flex items-center gap-3 py-2 border-b-2 border-dashed border-line last:border-b-0 text-[15px]">
                      <span className={`size-6 shrink-0 rounded-md grid place-items-center text-[13px] font-black ring-2 ring-[color:var(--outline)] ${x.done ? "bg-[#9be27a] text-[#111]" : "bg-field"}`} aria-hidden="true">{x.done ? "✓" : ""}</span>
                      <span className={`flex-1 min-w-0 break-words ${x.done ? "text-muted" : ""}`}>{x.title}</span>
                      {x.start_time && <span className="text-xs text-muted tabular-nums">{x.start_time.slice(0, 5)}</span>}
                    </li>
                  ))}
                </ul>
              )
            ) : (
            <div className="h-48" role="img" aria-label={`${t("Tasks completed")}: ${t("{a} of {b}", { a: r.doneTasks, b: r.totalTasks })}`}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={r.chart} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke={cssVar("--line", "#eeedf4")} strokeDasharray="4 4" />
                  <XAxis dataKey="day" tick={{ fill: cssVar("--muted", "#5b5a6e") }} tickLine={false} axisLine={false} fontSize={11} interval={mode === "month" ? 4 : 0} />
                  <YAxis allowDecimals={false} tick={{ fill: cssVar("--muted", "#5b5a6e") }} tickLine={false} axisLine={false} fontSize={11} />
                  <Tooltip cursor={{ fill: cssVar("--segment", "#f6f5fb") }} contentStyle={{ background: cssVar("--surface", "#fff"), border: `2px solid ${cssVar("--outline", "#111")}`, borderRadius: 12, color: cssVar("--ink", "#1b1a2e") }} />
                  <Bar dataKey="Done" name={t("Done")} stackId="a" fill="#7cc8ff" stroke={cssVar("--outline", "#111")} strokeWidth={2}>
                    {r.chart.map((c, i) => <Cell key={i} fill={i === r.best ? "#ffc93c" : "#7cc8ff"} />)}
                  </Bar>
                  <Bar dataKey="Pending" name={t("Pending")} stackId="a" fill={cssVar("--field", "#fff")} stroke={cssVar("--outline", "#111")} strokeWidth={2} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            )}
            {mode !== "day" && r.best >= 0 && (
              <p className="mt-3 rounded-2xl bg-mustard text-[#111] ring-2 ring-[#111] px-3 py-2 font-bold text-center">🏆 {t("Best day: {d} ({n} done)", { d: r.chart[r.best].day, n: r.chart[r.best].Done })}</p>
            )}
            {r.focus > 0 && <p className="text-sm font-semibold mt-3">⏱ {t("Focus time")}: {r.focus >= 60 ? `${Math.floor(r.focus / 60)}h ${r.focus % 60}m` : `${r.focus}m`}</p>}
          </Card>

          <Card className="flex flex-col gap-3">
            <h2 className="card-title">{t("Habit completion")}</h2>
            {r.habitRows.length === 0 ? <p className="text-muted text-sm">{t("No habits yet.")}</p> : r.habitRows.map((h) => (
              <div key={h.name} className="flex flex-col gap-1.5">
                <div className="flex justify-between gap-3 text-sm"><span className="min-w-0 break-words">{h.name}</span><span className="font-number shrink-0">{mode === "day" ? (h.due ? (h.pct >= 100 ? "✓" : "–") : t("Rest day")) : `${h.pct}%`}</span></div>
                <ProgressBar value={h.pct} label={h.name} color={h.pct >= 80 ? "bg-good" : "bg-mustard"} />
              </div>
            ))}
          </Card>

          <Card className="flex flex-col gap-2">
            <h2 className="card-title">{t("Goal achievement")}</h2>
            {r.goalPeriods.length === 0 ? <p className="text-muted text-sm">{t("No goals yet.")}</p> : (
              <ul className="grid grid-cols-2 gap-2.5">
                {r.goalPeriods.map((g) => (
                  <li key={g.p} className="rounded-2xl bg-[#d9c4ff] text-[#111] ring-2 ring-[#111] p-3">
                    <p className="text-xs capitalize font-bold">{t(({ year: "Yearly", month: "Monthly", week: "Weekly", day: "Daily" } as Record<string, string>)[g.p])}</p>
                    <p className="text-xl font-number">{t("{a} of {b}", { a: g.done, b: g.total })}</p>
                    <p className="text-xs font-semibold">{t("achieved · avg {n}%", { n: g.avg })}</p>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-xs text-faint">{t("Goals show their current progress.")}</p>
          </Card>

          <Card>
            <h2 className="card-title mb-2">{t("Health & growth")}</h2>
            {r.health.days === 0 && r.growth.pages === 0 && r.growth.learning === 0 ? (
              <p className="text-muted text-sm">{t("Nothing tracked in this period yet.")}</p>
            ) : (
              <ul className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <li className="rounded-2xl bg-field ring-2 ring-[color:var(--outline)] p-3"><p className="text-lg font-number">{r.health.water.toFixed(1)}</p><p className="text-xs text-muted">{t("glasses water / day")}</p></li>
                <li className="rounded-2xl bg-field ring-2 ring-[color:var(--outline)] p-3"><p className="text-lg font-number">{Math.round(r.health.steps).toLocaleString(locale())}</p><p className="text-xs text-muted">{t("steps / day")}</p></li>
                <li className="rounded-2xl bg-field ring-2 ring-[color:var(--outline)] p-3"><p className="text-lg font-number">{r.health.sleep.toFixed(1)} h</p><p className="text-xs text-muted">{t("sleep / night")}</p></li>
                <li className="rounded-2xl bg-field ring-2 ring-[color:var(--outline)] p-3"><p className="text-lg font-number">{r.health.workout} {t("min")}</p><p className="text-xs text-muted">{t("workout total")}</p></li>
                <li className="rounded-2xl bg-field ring-2 ring-[color:var(--outline)] p-3"><p className="text-lg font-number">{r.health.meditation} {t("min")}</p><p className="text-xs text-muted">{t("meditation total")}</p></li>
                <li className="rounded-2xl bg-field ring-2 ring-[color:var(--outline)] p-3"><p className="text-lg font-number">{r.growth.pages}</p><p className="text-xs text-muted">{t("pages read")}</p></li>
                <li className="rounded-2xl bg-field ring-2 ring-[color:var(--outline)] p-3"><p className="text-lg font-number">{r.growth.learning} {t("min")}</p><p className="text-xs text-muted">{t("learning + skills")}</p></li>
                <li className="rounded-2xl bg-field ring-2 ring-[color:var(--outline)] p-3"><p className="text-lg font-number">{r.growth.gratitude}</p><p className="text-xs text-muted">{t("gratitude entries")}</p></li>
              </ul>
            )}
            {r.health.days > 0 && <p className="text-xs text-faint mt-2">{t("Averages over {n} logged days.", { n: r.health.days })}</p>}
          </Card>

          <Card className="flex flex-col gap-3">
            <div className="flex justify-between items-baseline">
              <h2 className="card-title">{t("Spending")}</h2>
              <span className="font-number">{inr(r.spendTotal)}</span>
            </div>
            {r.spend.length === 0 ? <p className="text-muted text-sm">{t("No expenses in this period.")}</p> : r.spend.map(([c, v]) => (
              <div key={c} className="flex flex-col gap-1">
                <div className="flex justify-between text-sm"><span>{t(c)}</span><span className="font-semibold">{inr(v)}</span></div>
                <div className="h-3 rounded-full bg-field ring-2 ring-[color:var(--outline)] overflow-hidden"><div className="h-full rounded-full" style={{ width: `${(v / r.spendTotal) * 100}%`, background: CATEGORY_COLORS[c] ?? "#77768a" }} /></div>
              </div>
            ))}
          </Card>
        </div>
      )}
    </>
  );
}

type R = {
  chart: { day: string; Done: number; Pending: number }[]; doneTasks: number; totalTasks: number; focus: number;
  habitRows: { name: string; pct: number; done: number; due: number }[];
  goalPeriods: { p: string; total: number; done: number; avg: number }[];
  health: { days: number; water: number; steps: number; sleep: number; workout: number; meditation: number };
  growth: { pages: number; learning: number; gratitude: number };
  spend: [string, number][]; spendTotal: number; best: number; habitPct: number | null; score: number;
  taskList: { title: string; done: boolean; start_time: string | null }[]; gratitude: string[];
};

/** Score ring plus four bright tiles, the first thing on the report. */
function Summary({ mode, r }: { mode: Mode; r: R }) {
  const C = 2 * Math.PI * 42;
  const tiles: [string, string, string, string][] = [
    ["✅", r.totalTasks ? `${r.doneTasks}/${r.totalTasks}` : "–", t("Tasks"), "#ff8a7a"],
    ["🔁", r.habitPct != null ? `${r.habitPct}%` : "–", t("Habits"), "#9be27a"],
    ["⏱", r.focus ? fmtMin(r.focus) : "–", t("Focus"), "#a8dcff"],
    ["💧", r.health.days ? r.health.water.toFixed(mode === "day" ? 0 : 1) : "–", t("Water"), "#d9c4ff"],
  ];
  return (
    <Card className="flex items-center gap-3">
      <div className="relative size-[clamp(96px,28vw,116px)] shrink-0" role="img" aria-label={`${t(mode === "day" ? "day score" : "score")}: ${r.score}/100`}>
        <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
          <circle cx="50" cy="50" r="42" fill="var(--field)" stroke="var(--outline)" strokeWidth="14" />
          <circle cx="50" cy="50" r="42" fill="none" stroke="var(--field)" strokeWidth="9" />
          <circle cx="50" cy="50" r="42" fill="none" stroke={r.score >= 70 ? "#4cc35a" : "#ffc93c"} strokeWidth="9" strokeDasharray={`${(r.score / 100) * C} ${C}`} />
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center leading-none">
          <span><span className="block font-number text-[clamp(1.6rem,8vw,2.1rem)]">{r.score}</span><span className="text-xs font-bold text-muted">/100</span></span>
        </div>
      </div>
      <ul className="flex-1 min-w-0 grid grid-cols-2 gap-2">
        {tiles.map(([e, v, l, bg]) => (
          <li key={l} className="rounded-xl ring-2 ring-[#111] text-[#111] px-2 py-1.5 min-w-0" style={{ background: bg }}>
            <p className="font-number text-[clamp(0.9rem,4.2vw,1.1rem)] leading-tight truncate"><span aria-hidden="true">{e} </span>{v}</p>
            <p className="text-[clamp(9.5px,2.8vw,11px)] font-bold leading-tight break-words">{l}</p>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function fmtMin(m: number) { return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`; }

/** The same numbers as the screen, laid out for the saved picture / PDF. */
function buildDoc(mode: Mode, period: string, r: R): ReportDoc {
  const kept = r.habitRows.filter((h) => h.due > 0);
  const habitPct = kept.length ? Math.round(kept.reduce((s, h) => s + h.pct, 0) / kept.length) : 0;
  const taskPct = r.totalTasks ? Math.round((r.doneTasks / r.totalTasks) * 100) : 0;
  const sections: ReportDoc["sections"] = [
    { type: "tiles", items: [
      { value: `${r.doneTasks}/${r.totalTasks}`, label: `${t("Tasks completed")} · ${taskPct}%`, color: "#4F46E5" },
      { value: `${habitPct}%`, label: t("Habit completion"), color: habitPct >= 80 ? "#1A7A35" : "#1D1D1F" },
      { value: r.focus ? fmtMin(r.focus) : "–", label: t("Focus time") },
      { value: inr(r.spendTotal), label: t("Spending") },
    ] },
  ];
  if (mode === "day") {
    sections.push({ type: "text", title: t("Tasks"), lines: r.taskList.length ? r.taskList.map((x) => `${x.done ? "✓" : "○"}  ${x.start_time ? x.start_time.slice(0, 5) + "  " : ""}${x.title}`) : [t("No tasks for today")] });
  } else {
    sections.push({ type: "chart", title: t("Tasks completed"), bars: r.chart.map((c) => ({ label: c.day, done: c.Done, pending: c.Pending })), legend: [t("Done"), t("Pending")], showEvery: mode === "month" ? 5 : 1 });
  }
  sections.push({ type: "rows", title: t("Habit completion"), empty: t("No habits yet."),
    rows: r.habitRows.map((h) => ({ label: h.name, right: mode === "day" ? (h.due ? (h.pct >= 100 ? "✓" : "–") : t("Rest day")) : `${h.pct}%`, pct: h.pct, color: h.pct >= 80 ? "#4CC35A" : "#FFC93C" })) });
  if (r.goalPeriods.length) {
    sections.push({ type: "grid", title: t("Goal achievement"), empty: "", items: r.goalPeriods.map((g) => ({
      value: `${t(({ year: "Yearly", month: "Monthly", week: "Weekly", day: "Daily" } as Record<string, string>)[g.p])}: ${t("{a} of {b}", { a: g.done, b: g.total })}`,
      label: t("achieved · avg {n}%", { n: g.avg }) })) });
  }
  const hasHealth = r.health.days > 0 || r.growth.pages > 0 || r.growth.learning > 0;
  sections.push({ type: "grid", title: t("Health & growth"), empty: t("Nothing tracked in this period yet."),
    note: r.health.days > 1 ? t("Averages over {n} logged days.", { n: r.health.days }) : undefined,
    items: hasHealth ? [
      { value: r.health.water.toFixed(1), label: t("glasses water / day") },
      { value: Math.round(r.health.steps).toLocaleString(locale()), label: t("steps / day") },
      { value: `${r.health.sleep.toFixed(1)} h`, label: t("sleep / night") },
      { value: `${r.health.workout} ${t("min")}`, label: t("workout total") },
      { value: `${r.health.meditation} ${t("min")}`, label: t("meditation total") },
      { value: String(r.growth.pages), label: t("pages read") },
    ] : [] });
  sections.push({ type: "rows", title: t("Spending"), right: inr(r.spendTotal), empty: t("No expenses in this period."),
    rows: r.spend.map(([c, v]) => ({ label: t(c), right: inr(v), pct: r.spendTotal ? (v / r.spendTotal) * 100 : 0, color: CATEGORY_COLORS[c] ?? "#77768a" })) });
  if (mode === "day" && r.gratitude.length) sections.push({ type: "text", title: t("Grateful for"), lines: r.gratitude });
  return {
    app: "2027 – My Life Planner",
    title: t(mode === "day" ? "Daily report" : mode === "week" ? "Weekly report" : "Monthly report"),
    period,
    footer: t("Made with My Life Planner · {d}", { d: new Date().toLocaleDateString(locale(), { day: "numeric", month: "short", year: "numeric" }) }),
    sections,
  };
}

/** The 9:16 status card: one big score, a Gen Z line, and up to four stickers. */
function buildStory(mode: Mode, start: string, r: R): StoryDoc {
  const kept = r.habitRows.filter((h) => h.due > 0);
  const habitPct = kept.length ? Math.round(kept.reduce((s, h) => s + h.pct, 0) / kept.length) : null;
  const taskPct = r.totalTasks ? Math.round((r.doneTasks / r.totalTasks) * 100) : null;
  const parts = [taskPct, habitPct].filter((x): x is number => x != null);
  const score = parts.length ? Math.round(parts.reduce((a, b) => a + b, 0) / parts.length) : 0;
  const headline = t(score >= 90 ? "Ate and left no crumbs 💅" : score >= 70 ? "Main character energy ✨" : score >= 40 ? "Slow and steady wins 🐢" : "Tomorrow we go again 💪");
  const top = [...kept].sort((a, b) => b.pct - a.pct)[0];
  const stickers: StoryDoc["stickers"] = [];
  if (r.totalTasks) stickers.push({ emoji: "✅", value: `${r.doneTasks}/${r.totalTasks}`, label: t("tasks done") });
  if (habitPct != null) stickers.push({ emoji: "🔁", value: `${habitPct}%`, label: t("habits kept") });
  if (top && top.pct > 0) stickers.push({ emoji: "🏆", value: `${top.pct}%`, label: top.name });
  if (r.focus) stickers.push({ emoji: "⏱", value: fmtMin(r.focus), label: t("Focus time") });
  if (r.growth.pages) stickers.push({ emoji: "📖", value: String(r.growth.pages), label: t("pages read") });
  if (r.health.water) stickers.push({ emoji: "💧", value: r.health.water.toFixed(0), label: t("glasses water / day") });
  if (r.health.steps) stickers.push({ emoji: "👟", value: Math.round(r.health.steps).toLocaleString(locale()), label: t("steps / day") });
  const d = new Date(start + "T00:00");
  return {
    tag: "MY LIFE PLANNER · 2027",
    date: mode === "month" ? d.toLocaleDateString(locale(), { month: "short" }) : d.toLocaleDateString(locale(), { day: "numeric", month: "short" }),
    kicker: t(mode === "day" ? "TODAY'S RECAP" : mode === "week" ? "THIS WEEK'S RECAP" : "THIS MONTH'S RECAP"),
    headline, score, scoreLabel: t(mode === "day" ? "day score" : "score"),
    stickers: stickers.slice(0, 4),
    footer: t("made with My Life Planner"),
    hashtag: "#2027goals #glowup",
  };
}
