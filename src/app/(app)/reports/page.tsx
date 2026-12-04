"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { createClient } from "@/lib/supabase/client";
import { addDays, todayISO, toISODate } from "@/lib/dates";
import { CATEGORY_COLORS, inr } from "@/lib/money";
import { Card, PageHeader, ProgressBar } from "@/components/ui";
import { locale, t } from "@/lib/t";
import { cssVar } from "@/lib/theme";

type Mode = "week" | "month";

function rangeFor(mode: Mode, offset: number) {
  const now = new Date();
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
  tasks: { task_date: string; done: boolean }[];
  habits: { id: string; name: string; target: number }[];
  logs: { habit_id: string; log_date: string; value: number }[];
  goals: { period: string; progress: number }[];
  health: { log_date: string; water_glasses: number; steps: number; sleep_hours: number; workout_min: number; meditation_min: number }[];
  growth: { reading_pages: number; learning_min: number; skill_min: number; gratitude: string | null }[];
  expenses: { category: string; amount: number }[];
};

export default function ReportsPage() {
  const [mode, setMode] = useState<Mode>("week");
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState<Data | null>(null);
  const { start, end, label } = rangeFor(mode, offset);
  const today = todayISO();

  const load = useCallback(async () => {
    const s = createClient();
    const [tk, h, l, g, he, gr, ex] = await Promise.all([
      s.from("tasks").select("task_date,done").gte("task_date", start).lte("task_date", end),
      s.from("habits").select("id,name,target").eq("archived", false),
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

  const r = useMemo(() => {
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
      return { name: h.name, pct: elapsed.length ? Math.round((done / elapsed.length) * 100) : 0, done };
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
    return {
      chart, doneTasks, totalTasks: data.tasks.length, habitRows, goalPeriods,
      health: { days: hl.length, water: avg((x) => x.water_glasses), steps: avg((x) => x.steps), sleep: avg((x) => x.sleep_hours), workout: hl.reduce((s, x) => s + x.workout_min, 0), meditation: hl.reduce((s, x) => s + x.meditation_min, 0) },
      growth: { pages: data.growth.reduce((s, x) => s + x.reading_pages, 0), learning: data.growth.reduce((s, x) => s + x.learning_min + x.skill_min, 0), gratitude: data.growth.filter((x) => x.gratitude?.trim()).length },
      spend: [...spend.entries()].sort((a, b) => b[1] - a[1]), spendTotal,
    };
  }, [data, start, end, today, mode]);

  return (
    <>
      <PageHeader title={t("Reports")} />
      <div role="tablist" className="grid grid-cols-2 bg-segment rounded-2xl p-1 mb-3">
        {(["week", "month"] as Mode[]).map((m) => (
          <button key={m} role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setOffset(0); }}
            className={`h-10 rounded-xl text-sm ${mode === m ? "bg-surface font-bold" : "text-muted font-semibold"}`}>
            {t(m === "week" ? "Weekly" : "Monthly")}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between bg-surface rounded-2xl px-2 mb-4">
        <button onClick={() => setOffset((o) => o - 1)} aria-label={t("Previous period")} className="size-11 text-brand font-bold text-xl">‹</button>
        <span className="font-bold">{label}</span>
        <button onClick={() => setOffset((o) => o + 1)} disabled={offset >= 0} aria-label={t("Next period")} className="size-11 text-brand font-bold text-xl disabled:opacity-30">›</button>
      </div>

      {!r ? <p className="text-muted">{t("Loading…")}</p> : (
        <div className="flex flex-col gap-3">
          <Card>
            <div className="flex justify-between items-baseline mb-3">
              <h2 className="font-bold">{t("Tasks completed")}</h2>
              <span className="text-sm font-bold text-good">
                {t("{a} of {b}", { a: r.doneTasks, b: r.totalTasks })}{r.totalTasks ? ` · ${Math.round((r.doneTasks / r.totalTasks) * 100)}%` : ""}
              </span>
            </div>
            <div className="h-48" role="img" aria-label={`${t("Tasks completed")}: ${t("{a} of {b}", { a: r.doneTasks, b: r.totalTasks })}`}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={r.chart} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke={cssVar("--line", "#eeedf4")} />
                  <XAxis dataKey="day" tick={{ fill: cssVar("--muted", "#5b5a6e") }} tickLine={false} axisLine={false} fontSize={11} interval={mode === "month" ? 4 : 0} />
                  <YAxis allowDecimals={false} tick={{ fill: cssVar("--muted", "#5b5a6e") }} tickLine={false} axisLine={false} fontSize={11} />
                  <Tooltip cursor={{ fill: cssVar("--segment", "#f6f5fb") }} contentStyle={{ background: cssVar("--surface", "#fff"), border: "none", borderRadius: 12, color: cssVar("--ink", "#1b1a2e") }} />
                  <Bar dataKey="Done" name={t("Done")} stackId="a" fill={cssVar("--brand", "#4f46e5")} />
                  <Bar dataKey="Pending" name={t("Pending")} stackId="a" fill={cssVar("--check", "#c9c6f5")} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="flex flex-col gap-3">
            <h2 className="font-bold">{t("Habit completion")}</h2>
            {r.habitRows.length === 0 ? <p className="text-muted text-sm">{t("No habits yet.")}</p> : r.habitRows.map((h) => (
              <div key={h.name} className="flex flex-col gap-1.5">
                <div className="flex justify-between text-sm"><span>{h.name}</span><span className="font-bold">{h.pct}%</span></div>
                <ProgressBar value={h.pct} label={h.name} />
              </div>
            ))}
          </Card>

          <Card className="flex flex-col gap-2">
            <h2 className="font-bold">{t("Goal achievement")}</h2>
            {r.goalPeriods.length === 0 ? <p className="text-muted text-sm">{t("No goals yet.")}</p> : (
              <ul className="grid grid-cols-2 gap-2.5">
                {r.goalPeriods.map((g) => (
                  <li key={g.p} className="rounded-2xl bg-canvas p-3">
                    <p className="text-xs text-muted capitalize font-semibold">{t(({ year: "Yearly", month: "Monthly", week: "Weekly", day: "Daily" } as Record<string, string>)[g.p])}</p>
                    <p className="text-xl font-extrabold">{t("{a} of {b}", { a: g.done, b: g.total })}</p>
                    <p className="text-xs text-muted">{t("achieved · avg {n}%", { n: g.avg })}</p>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-xs text-faint">{t("Goals show their current progress.")}</p>
          </Card>

          <Card>
            <h2 className="font-bold mb-2">{t("Health & growth")}</h2>
            {r.health.days === 0 && r.growth.pages === 0 && r.growth.learning === 0 ? (
              <p className="text-muted text-sm">{t("Nothing tracked in this period yet.")}</p>
            ) : (
              <ul className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <li className="rounded-2xl bg-canvas p-3"><p className="text-lg font-extrabold">{r.health.water.toFixed(1)}</p><p className="text-xs text-muted">{t("glasses water / day")}</p></li>
                <li className="rounded-2xl bg-canvas p-3"><p className="text-lg font-extrabold">{Math.round(r.health.steps).toLocaleString(locale())}</p><p className="text-xs text-muted">{t("steps / day")}</p></li>
                <li className="rounded-2xl bg-canvas p-3"><p className="text-lg font-extrabold">{r.health.sleep.toFixed(1)} h</p><p className="text-xs text-muted">{t("sleep / night")}</p></li>
                <li className="rounded-2xl bg-canvas p-3"><p className="text-lg font-extrabold">{r.health.workout} {t("min")}</p><p className="text-xs text-muted">{t("workout total")}</p></li>
                <li className="rounded-2xl bg-canvas p-3"><p className="text-lg font-extrabold">{r.health.meditation} {t("min")}</p><p className="text-xs text-muted">{t("meditation total")}</p></li>
                <li className="rounded-2xl bg-canvas p-3"><p className="text-lg font-extrabold">{r.growth.pages}</p><p className="text-xs text-muted">{t("pages read")}</p></li>
                <li className="rounded-2xl bg-canvas p-3"><p className="text-lg font-extrabold">{r.growth.learning} {t("min")}</p><p className="text-xs text-muted">{t("learning + skills")}</p></li>
                <li className="rounded-2xl bg-canvas p-3"><p className="text-lg font-extrabold">{r.growth.gratitude}</p><p className="text-xs text-muted">{t("gratitude entries")}</p></li>
              </ul>
            )}
            {r.health.days > 0 && <p className="text-xs text-faint mt-2">{t("Averages over {n} logged days.", { n: r.health.days })}</p>}
          </Card>

          <Card className="flex flex-col gap-3">
            <div className="flex justify-between items-baseline">
              <h2 className="font-bold">{t("Spending")}</h2>
              <span className="text-sm font-bold">{inr(r.spendTotal)}</span>
            </div>
            {r.spend.length === 0 ? <p className="text-muted text-sm">{t("No expenses in this period.")}</p> : r.spend.map(([c, v]) => (
              <div key={c} className="flex flex-col gap-1">
                <div className="flex justify-between text-sm"><span>{t(c)}</span><span className="font-semibold">{inr(v)}</span></div>
                <div className="h-2 rounded bg-line"><div className="h-2 rounded" style={{ width: `${(v / r.spendTotal) * 100}%`, background: CATEGORY_COLORS[c] ?? "#77768a" }} /></div>
              </div>
            ))}
          </Card>
        </div>
      )}
    </>
  );
}
