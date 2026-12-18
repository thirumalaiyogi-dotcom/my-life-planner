"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { addDays, isDue, formatLong } from "@/lib/dates";
import { Card, LoadingRows, PageHeader, ProgressBar } from "@/components/ui";
import { useToast } from "@/components/Toast";
import { Art } from "@/components/art/Art";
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
          <Card className="!p-4 flex items-center gap-3">
            <div className="flex-1 min-w-0 flex flex-col gap-1">
              <p className="text-sm font-bold text-muted">{last ? t("Last week") : t("This week so far")}</p>
              <p className="font-number text-[clamp(2.6rem,13vw,3.4rem)] leading-none">{r.score}%</p>
              <p className="text-[15px] font-semibold leading-snug">{verdict}</p>
            </div>
            <Art name={r.score >= 50 ? "arun-fist" : "priya-coffee"} width={96} className="shrink-0" />
          </Card>

          <ul className="grid grid-cols-3 gap-3">
            {([["✅", `${r.doneTasks}/${r.totalTasks}`, t("tasks done"), "#d9c4ff"], ["🎯", `${r.habitPct}%`, t("habits kept"), "#9be27a"], ["⏱", r.focus >= 60 ? `${Math.floor(r.focus / 60)}h` : `${r.focus}m`, t("Focus time"), "#a8dcff"]] as const).map(([e, v, l, bg]) => (
              <li key={l} className="rounded-2xl shadow-card text-[#111] p-2.5 flex flex-col items-center text-center gap-0.5 min-w-0" style={{ background: bg }}>
                <span aria-hidden="true" className="text-xl leading-none">{e}</span>
                <span className="font-number text-[clamp(1.1rem,5.4vw,1.5rem)] leading-tight">{v}</span>
                <span className="text-[clamp(10px,3vw,12px)] font-bold leading-tight">{l}</span>
              </li>
            ))}
          </ul>

          {(r.best || r.weakest) && (
            <div className="flex flex-col gap-3">
              {r.best && <div className="rounded-3xl bg-good-soft shadow-card p-4 flex gap-3 items-start">
                <span className="size-9 shrink-0 rounded-full bg-[#9be27a] text-[#111] ring-2 ring-[#111] grid place-items-center font-number" aria-hidden="true">1</span>
                <div className="min-w-0"><p className="font-display font-extrabold">{t("What went well")}</p><p className="font-semibold break-words">{r.best.name} · {r.best.done}/{r.best.due}</p></div>
              </div>}
              {r.weakest && <div className="rounded-3xl bg-warn-soft shadow-card p-4 flex gap-3 items-start">
                <span className="size-9 shrink-0 rounded-full bg-mustard text-[#111] ring-2 ring-[#111] grid place-items-center font-number" aria-hidden="true">2</span>
                <div className="min-w-0"><p className="font-display font-extrabold">{t("Needs attention")}</p><p className="font-semibold break-words">{r.weakest.name} · {r.weakest.done}/{r.weakest.due}</p>
                <p className="text-sm text-muted">{t("Tip: make it smaller, or tie it to something you already do.")}</p></div>
              </div>}
            </div>
          )}

          {r.rows.length > 0 && (
            <Card className="flex flex-col gap-3">
              <h2 className="card-title">{t("Habit completion")}</h2>
              {r.rows.map((h) => (
                <div key={h.name} className="flex flex-col gap-1.5">
                  <div className="flex justify-between gap-3 text-sm"><span className="min-w-0 break-words">{h.name}</span><span className="font-number shrink-0">{h.done}/{h.due}</span></div>
                  <ProgressBar value={h.pct} label={h.name} color={h.pct >= 80 ? "bg-good" : "bg-mustard"} />
                </div>
              ))}
            </Card>
          )}

          <Card className="flex flex-col gap-3">
            <div>
              <h2 className="font-display font-extrabold text-xl flex items-center gap-2"><span aria-hidden="true">🏆</span>{t("Next week's top 3")}</h2>
              <p className="text-sm text-muted">{t("The 3 things that matter most. They go on {d} as starred tasks.", { d: formatLong(nextMonday) })}</p>
            </div>
            {top.map((v, i) => (
              <label key={i} className="flex items-center gap-3">
                <span className="relative size-10 shrink-0 grid place-items-center" aria-hidden="true"><svg viewBox="0 0 24 24" className="absolute inset-0 size-full"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5-4.9-4.5 6.6-.8z" fill="#ffc93c" stroke="var(--outline)" strokeWidth="1.8" strokeLinejoin="round" /></svg><span className="relative font-number text-sm text-[#111] mt-0.5">{i + 1}</span></span>
                <input value={v} disabled={saved} onChange={(e) => setTop((p) => p.map((x, k) => (k === i ? e.target.value : x)))} maxLength={200}
                  aria-label={t("Top task {n}", { n: i + 1 })} placeholder={t("Type a task…")}
                  className="h-12 flex-1 min-w-0 rounded-xl px-3 outline-none focus:ring-4 focus:ring-mustard/50" />
              </label>
            ))}
            <button type="button" onClick={saveTop} disabled={saved || !top.some((x) => x.trim())}
              className="tap h-14 rounded-full bg-brand font-display font-extrabold text-lg disabled:opacity-50">{saved ? `✓ ${t("Saved")}` : t("Plan next week")}</button>
          </Card>

          <Link href="/reports" className="tap h-14 rounded-full bg-[#ff8ac6] text-[#111] shadow-card font-bold grid place-items-center">✨ {t("Share as status image")}</Link>
        </div>
      )}
    </>
  );
}
