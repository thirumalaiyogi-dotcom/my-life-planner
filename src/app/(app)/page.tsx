"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useTasks } from "@/hooks/useTasks";
import { useHabits } from "@/hooks/useHabits";
import { useGoals } from "@/hooks/useGoals";
import { formatLong, greeting, todayISO } from "@/lib/dates";
import TaskRow from "@/components/TaskRow";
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
  const { tasks, loading: tLoading, update } = useTasks(today);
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
  const pending = tasks.length - doneTasks;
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

  return (
    <>
      <header className="flex items-center justify-between mb-4">
        <div>
          <p className="text-[13px] text-muted font-medium">{formatLong(today)}</p>
          <h1 className="text-2xl font-extrabold tracking-tight">{greeting()}{name ? `, ${name}` : ""}</h1>
        </div>
        <Link href="/profile" aria-label={t("Profile")}
          className="size-11 rounded-full bg-brand-soft text-brand font-bold grid place-items-center uppercase">
          {name.slice(0, 1) || "•"}
        </Link>
      </header>

      {showOnboarding && <div className="mb-4"><Onboarding name={name} onDone={finishOnboarding} /></div>}

      <section className="bg-brand text-white rounded-3xl p-5 flex items-center gap-5">
        <Ring pct={pct} />
        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] opacity-85 font-medium">{t("Today's productivity")}</span>
          <span className="text-lg font-bold leading-snug">
            {t("{a} of {b} tasks done", { a: doneTasks, b: tasks.length })}<br />{t("{a} of {b} habits checked", { a: doneHabits, b: habits.length })}
          </span>
          {!loading && total === 0 && <span className="text-xs opacity-85">{t("Add a task or a habit to get started")}</span>}
        </div>
      </section>

      {!showOnboarding && !loading && total > 0 && <ReminderNudge />}

      <div className="grid grid-cols-3 gap-2.5 mt-3.5">
        <Card><p className="text-[22px] font-extrabold text-good">{doneTasks}</p><p className="text-xs text-muted font-medium">{t("Completed")}</p></Card>
        <Card><p className="text-[22px] font-extrabold text-warn">{pending}</p><p className="text-xs text-muted font-medium">{t("Pending")}</p></Card>
        <Card><p className="text-[22px] font-extrabold">{bestStreak} {t(bestStreak === 1 ? "day" : "days")}</p><p className="text-xs text-muted font-medium">{t("Best streak")}</p></Card>
      </div>

      <div className="flex justify-between items-baseline mt-6 mb-2.5">
        <h2 className="text-[17px] font-bold">{t("Today's tasks")}</h2>
        <Link href="/planner" className="text-[13px] font-semibold text-brand">{t("See all")}</Link>
      </div>
      <Card className="py-1.5">
        {tasks.length === 0 ? (
          <p className="text-muted py-3">{t("No tasks yet.")} <Link href="/planner" className="text-brand font-semibold">{t("Plan your day")}</Link></p>
        ) : (
          <ul>{tasks.slice(0, 5).map((t) => <TaskRow key={t.id} task={t} onToggle={() => update(t.id, { done: !t.done })} />)}</ul>
        )}
      </Card>

      <div className="flex justify-between items-baseline mt-6 mb-2.5">
        <h2 className="text-[17px] font-bold">{t("Daily habits")}</h2>
        <Link href="/habits" className="text-[13px] font-semibold text-brand">{t("Manage")}</Link>
      </div>
      {habits.length === 0 ? (
        <Card><p className="text-muted">{t("No habits yet.")} <Link href="/habits" className="text-brand font-semibold">{t("Create one")}</Link></p></Card>
      ) : (
        <div className="grid sm:grid-cols-2 gap-2.5">
          {habits.map((h) => (
            <Card key={h.id} className="flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <p className="font-bold truncate">{h.name}</p>
                <p className="text-xs text-muted">{t("{n}-day streak", { n: stats[h.id]?.current ?? 0 })}</p>
              </div>
              <HabitCheck habit={h} value={valueOn(h.id, today)} onChange={(v) => setValue(h.id, today, v)} />
            </Card>
          ))}
        </div>
      )}

      <div className="flex justify-between items-baseline mt-6 mb-2.5">
        <h2 className="text-[17px] font-bold">{t("Goal progress")}</h2>
        <Link href="/goals" className="text-[13px] font-semibold text-brand">{t("All goals")}</Link>
      </div>
      <Card className="flex flex-col gap-3.5">
        {topGoals.length === 0 ? (
          <p className="text-muted">{t("No goals yet.")} <Link href="/goals" className="text-brand font-semibold">{t("Set your first goal")}</Link></p>
        ) : topGoals.map((g) => (
          <div key={g.id} className="flex flex-col gap-1.5">
            <div className="flex justify-between text-sm gap-2">
              <span className="font-semibold">{g.title}</span>
              <span className="text-muted capitalize shrink-0">{t(g.period)} · {g.progress}%</span>
            </div>
            <ProgressBar value={g.progress} label={g.title} />
          </div>
        ))}
      </Card>
    </>
  );
}
