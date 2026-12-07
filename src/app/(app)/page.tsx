"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useTasks } from "@/hooks/useTasks";
import { useHabits } from "@/hooks/useHabits";
import { useGoals } from "@/hooks/useGoals";
import { formatLong, greeting, todayISO } from "@/lib/dates";
import TaskRow from "@/components/TaskRow";
import Icon from "@/components/Icon";
import HabitCheck from "@/components/HabitCheck";
import { Card, ProgressBar } from "@/components/ui";
import Onboarding from "@/components/Onboarding";
import { ReminderNudge } from "@/components/Reminders";
import { t } from "@/lib/t";

const ONBOARD_KEY = "mlp-onboarded";
function readFlag() {
  try { return localStorage.getItem(ONBOARD_KEY) === "1"; } catch { return false; }
}

function Ring({ pct }: { pct: number }) {
  const c = 2 * Math.PI * 40;
  return (
    <svg width="96" height="96" viewBox="0 0 96 96" role="img" aria-label={`${pct}%`} className="shrink-0">
      <circle cx="48" cy="48" r="40" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="10" />
      <circle cx="48" cy="48" r="40" fill="none" stroke="#fff" strokeWidth="10" strokeLinecap="round"
        strokeDasharray={`${(pct / 100) * c} ${c}`} transform="rotate(-90 48 48)" />
      <text x="48" y="54" textAnchor="middle" fontSize="20" fontWeight="800" fill="#fff">{pct}%</text>
    </svg>
  );
}

export default function TodayPage() {
  const today = todayISO();
  const { tasks, loading: tLoading, update, add, remove } = useTasks(today);
  const [draft, setDraft] = useState("");
  const { habits, stats, valueOn, setValue, loading: hLoading, reload: reloadHabits } = useHabits();
  const { goals, loading: gLoading, reload: reloadGoals } = useGoals();
  const [onboarded, setOnboarded] = useState(readFlag);
  const [name, setName] = useState("");

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const { data: p } = await supabase.from("profiles").select("full_name").eq("id", data.user.id).maybeSingle();
      setName((p?.full_name || data.user.email?.split("@")[0] || "").split(" ")[0]);
    });
  }, []);

  const doneTasks = tasks.filter((t) => t.done).length;
  const doneHabits = habits.filter((h) => valueOn(h.id, today) >= h.target).length;
  const total = tasks.length + habits.length;
  const pct = total ? Math.round(((doneTasks + doneHabits) / total) * 100) : 0;
  const bestStreak = habits.reduce((m, h) => Math.max(m, stats[h.id]?.current ?? 0), 0);
  const topGoals = [...goals].sort((a, b) => ["year", "month", "week", "day"].indexOf(a.period) - ["year", "month", "week", "day"].indexOf(b.period)).slice(0, 3);
  const loading = tLoading || hLoading || gLoading;
  const showOnboarding = !loading && !onboarded && habits.length === 0 && goals.length === 0 && tasks.length === 0;

  function finishOnboarding() {
    try { localStorage.setItem(ONBOARD_KEY, "1"); } catch {}
    setOnboarded(true);
    reloadHabits();
    reloadGoals();
  }

  async function quickAdd(e: React.FormEvent) {
    e.preventDefault();
    const title = draft.trim();
    if (!title) return;
    setDraft("");
    await add({ title, priority: "medium", start_time: null });
  }

  return (
    <>
      <header className="flex items-center justify-between mb-4">
        <div>
          <p className="text-sm text-muted font-medium">{formatLong(today)}</p>
          <h1 className="text-[26px] font-extrabold tracking-tight">{greeting()}{name ? `, ${name}` : ""}</h1>
        </div>
        <Link href="/profile" aria-label={t("Settings")}
          className="size-12 rounded-full bg-brand-soft text-brand font-bold text-lg grid place-items-center uppercase">
          {name.slice(0, 1) || "•"}
        </Link>
      </header>

      {showOnboarding && <div className="mb-4"><Onboarding name={name} onDone={finishOnboarding} /></div>}

      <section className="bg-brand text-white rounded-3xl p-5 flex items-center gap-5">
        <Ring pct={pct} />
        <div className="flex flex-col gap-1.5">
          <span className="text-sm opacity-85 font-medium">{t("Today's productivity")}</span>
          <span className="text-lg font-bold leading-snug">
            {total === 0 ? t("Add a task or a habit to get started") : t("{a} of {b} done", { a: doneTasks + doneHabits, b: total })}
          </span>
          {bestStreak > 0 && <span className="text-sm font-semibold">🔥 {t("{n}-day streak", { n: bestStreak })}</span>}
        </div>
      </section>

      {!showOnboarding && !loading && total > 0 && <ReminderNudge />}

      <form onSubmit={quickAdd} className="mt-4 flex gap-2">
        <label className="sr-only" htmlFor="quick-task">{t("New task")}</label>
        <input id="quick-task" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={200} placeholder={t("Add a task for today…")}
          className="flex-1 h-14 rounded-2xl bg-surface border border-line px-4 text-base" />
        <button aria-label={t("Add")} className="size-14 rounded-2xl bg-brand text-white text-2xl font-bold shrink-0">+</button>
      </form>

      <div className="flex justify-between items-baseline mt-6 mb-2.5">
        <h2 className="text-lg font-bold flex items-center gap-2"><Icon name="check" size={20} className="text-brand" />{t("Today's checklist")}</h2>
        {habits.length === 0 && !loading && <Link href="/habits" className="text-sm font-semibold text-brand">{t("+ New habit")}</Link>}
      </div>
      {loading ? null : total === 0 ? (
        <Card><p className="text-muted">{t("Nothing here yet. Type a task above, or add a daily habit.")}</p></Card>
      ) : (
        <Card className="py-1.5">
          <ul>
            {habits.map((h) => (
              <li key={h.id} className="flex items-center gap-3 min-h-16 py-2 border-b border-line last:border-b-0">
                <span className="flex-1 min-w-0">
                  <span className={`block font-bold truncate ${valueOn(h.id, today) >= h.target ? "text-faint line-through" : ""}`}>{h.name}</span>
                  <span className="block text-xs text-muted">{t("Daily habit")}{(stats[h.id]?.current ?? 0) > 0 ? ` · 🔥 ${t("{n}-day streak", { n: stats[h.id].current })}` : ""}</span>
                </span>
                <HabitCheck habit={h} value={valueOn(h.id, today)} onChange={(v) => setValue(h.id, today, v)} />
              </li>
            ))}
            {tasks.map((task) => (
              <TaskRow key={task.id} task={task} onToggle={() => update(task.id, { done: !task.done })}
                onRename={(title) => update(task.id, { title })} onDelete={() => remove(task.id)} />
            ))}
          </ul>
        </Card>
      )}

      {topGoals.length > 0 && (
        <>
          <div className="flex justify-between items-baseline mt-6 mb-2.5">
            <h2 className="text-lg font-bold flex items-center gap-2"><Icon name="goals" size={20} className="text-streak" />{t("Goal progress")}</h2>
            <Link href="/goals" className="text-sm font-semibold text-brand">{t("All goals")}</Link>
          </div>
          <Card className="flex flex-col gap-3.5">
            {topGoals.map((g) => (
              <div key={g.id} className="flex flex-col gap-1.5">
                <div className="flex justify-between text-sm gap-2">
                  <span className="font-semibold">{g.title}</span>
                  <span className="text-muted shrink-0">{g.progress}%</span>
                </div>
                <ProgressBar value={g.progress} label={g.title} />
              </div>
            ))}
          </Card>
        </>
      )}
    </>
  );
}
