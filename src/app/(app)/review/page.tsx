"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { addDays, isDue, formatLong } from "@/lib/dates";
import { Card, LoadingRows, PageHeader, ProgressBar } from "@/components/ui";
import { useToast } from "@/components/Toast";
import { markReviewed, reviewWeek } from "@/lib/review";
import { haptic } from "@/lib/haptic";
import { t } from "@/lib/t";

type D = {
  tasks: { done: boolean; focus_min: number | null }[];
  habits: { id: string; name: string; target: number; days: number[] | null }[];
  logs: { habit_id: string; log_date: string; value: number }[];
};

/** Weekly review: how the week went, then pick next week's top 3. */
export default function ReviewPage() {
  const { start, end, last } = reviewWeek();
  const [d, setD] = useState<D | null>(null);
  const [top, setTop] = useState(["", "", ""]);
  const [saved, setSaved] = useState(false);
  const toast = useToast();
  const nextMonday = last ? addDays(end, 1) : addDays(start, 7);

  useEffect(() => {
    markReviewed(start);
    const s = createClient();
    Promise.all([
      s.from("tasks").select("done,focus_min").gte("task_date", start).lte("task_date", end),
      s.from("habits").select("id,name,target,days").eq("archived", false).order("sort"),
      s.from("habit_logs").select("habit_id,log_date,value").gte("log_date", start).lte("log_date", end),
    ]).then(([a, b, c]) => setD({ tasks: a.data ?? [], habits: b.data ?? [], logs: c.data ?? [] }));
  }, [start, end]);

  const r = (() => {
    if (!d) return null;
    const days: string[] = [];
    for (let x = start; x <= end; x = addDays(x, 1)) days.push(x);
    const rows = d.habits.map((h) => {
      const due = days.filter((x) => isDue(h.days, x)).length;
      const done = Math.min(due, new Set(d.logs.filter((l) => l.habit_id === h.id && l.value >= h.target && l.log_date >= start && l.log_date <= end && isDue(h.days, l.log_date)).map((l) => l.log_date)).size);
      return { name: h.name, due, done, pct: due ? Math.min(100, Math.round((done / due) * 100)) : 0 };
    }).filter((x) => x.due > 0);
    const habitPct = rows.length ? Math.round(rows.reduce((s, x) => s + x.pct, 0) / rows.length) : 0;
    const doneTasks = d.tasks.filter((x) => x.done).length;
    const taskPct = d.tasks.length ? Math.round((doneTasks / d.tasks.length) * 100) : 0;
    const sorted = [...rows].sort((a, b) => b.pct - a.pct);
    const score = Math.round((rows.length && d.tasks.length) ? (habitPct + taskPct) / 2 : rows.length ? habitPct : taskPct);
    return {
      score, habitPct, taskPct, doneTasks, totalTasks: d.tasks.length,
      focus: d.tasks.reduce((s, x) => s + (x.focus_min ?? 0), 0),
      best: sorted[0]?.pct ? sorted[0] : null,
      weakest: sorted.length > 1 && sorted[sorted.length - 1].pct < 70 ? sorted[sorted.length - 1] : null,
      rows: sorted,
    };
  })();

  async function saveTop() {
    const titles = top.map((x) => x.trim()).filter(Boolean);
    if (!titles.length) return;
    const { error } = await createClient().from("tasks").insert(titles.map((title) => ({ title, priority: "high", starred: true, task_date: nextMonday })));
    if (error) { toast(error.message, "info"); return; }
    haptic("success"); setSaved(true);
    toast(t("Added to {d}", { d: formatLong(nextMonday) }));
  }

  const verdict = !r ? "" : r.score >= 80 ? t("Excellent week. Keep the rhythm.") : r.score >= 50 ? t("Solid week. Small fixes will make it great.") : t("A slow week. Pick just one thing to fix next week.");

  return (
    <>
      <PageHeader title={t("Weekly review")} sub={`${formatLong(start)} – ${formatLong(end)}`} back="/progress" />
      {!r ? <LoadingRows rows={4} /> : (
        <div className="flex flex-col gap-3">
          <Card className="!p-5 flex flex-col gap-2">
            <p className="text-sm font-semibold text-muted">{last ? t("Last week") : t("This week so far")}</p>
            <p className="text-5xl font-extrabold tracking-tight tabular-nums">{r.score}%</p>
            <p className="text-[15px]">{verdict}</p>
          </Card>

          <div className="grid grid-cols-2 gap-3">
            <Card><p className="text-2xl font-extrabold tabular-nums">{r.doneTasks}/{r.totalTasks}</p><p className="text-sm text-muted">{t("tasks done")}</p></Card>
            <Card><p className="text-2xl font-extrabold tabular-nums">{r.habitPct}%</p><p className="text-sm text-muted">{t("habits kept")}</p></Card>
          </div>

          {(r.best || r.weakest) && (
            <Card className="flex flex-col gap-3">
              {r.best && <div><p className="text-xs font-bold uppercase tracking-wider text-good">{t("What went well")}</p><p className="font-semibold">{r.best.name} · {r.best.done}/{r.best.due}</p></div>}
              {r.weakest && <div><p className="text-xs font-bold uppercase tracking-wider text-warn">{t("Needs attention")}</p><p className="font-semibold">{r.weakest.name} · {r.weakest.done}/{r.weakest.due}</p>
                <p className="text-sm text-muted">{t("Tip: make it smaller, or tie it to something you already do.")}</p></div>}
            </Card>
          )}

          {r.rows.length > 0 && (
            <Card className="flex flex-col gap-3">
              <h2 className="card-title">{t("Habit completion")}</h2>
              {r.rows.map((h) => (
                <div key={h.name} className="flex flex-col gap-1.5">
                  <div className="flex justify-between gap-3 text-sm"><span className="min-w-0 break-words">{h.name}</span><span className="font-bold shrink-0">{h.done}/{h.due}</span></div>
                  <ProgressBar value={h.pct} label={h.name} color={h.pct >= 80 ? "bg-good" : "bg-brand"} />
                </div>
              ))}
            </Card>
          )}

          <Card className="flex flex-col gap-3">
            <div>
              <h2 className="card-title">{t("Next week's top 3")}</h2>
              <p className="text-sm text-muted">{t("The 3 things that matter most. They go on {d} as starred tasks.", { d: formatLong(nextMonday) })}</p>
            </div>
            {top.map((v, i) => (
              <label key={i} className="flex items-center gap-3">
                <span className="size-8 shrink-0 rounded-full bg-brand-soft text-brand grid place-items-center font-bold">{i + 1}</span>
                <input value={v} disabled={saved} onChange={(e) => setTop((p) => p.map((x, k) => (k === i ? e.target.value : x)))} maxLength={200}
                  aria-label={t("Top task {n}", { n: i + 1 })} placeholder={t("Type a task…")}
                  className="h-12 flex-1 min-w-0 rounded-xl border border-line bg-surface px-3 outline-none focus:border-brand" />
              </label>
            ))}
            <button type="button" onClick={saveTop} disabled={saved || !top.some((x) => x.trim())}
              className="tap h-12 rounded-2xl bg-brand text-white font-bold disabled:opacity-50">{saved ? `✓ ${t("Saved")}` : t("Plan next week")}</button>
          </Card>

          <Link href="/reports" className="tap h-12 rounded-2xl bg-surface shadow-card text-brand font-bold grid place-items-center">{t("Share as status image")}</Link>
        </div>
      )}
    </>
  );
}
