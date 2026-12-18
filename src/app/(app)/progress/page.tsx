"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useGoals } from "@/hooks/useGoals";
import { useHabits } from "@/hooks/useHabits";
import { addDays, isDue, toISODate, todayISO } from "@/lib/dates";
import { inr } from "@/lib/money";
import { Card, PageHeader, ProgressBar } from "@/components/ui";
import Icon from "@/components/Icon";
import { t } from "@/lib/t";
import { useAppMode } from "@/lib/mode";

/** This month's spending, budget and savings, plus tasks done this week. */
function useMoneySummary() {
  const [s, setS] = useState<{ spent: number; budget: number; saved: number; target: number; tasks: number } | null>(null);
  useEffect(() => {
    const today = todayISO();
    const start = today.slice(0, 8) + "01";
    const [y, m] = start.split("-").map(Number);
    const end = toISODate(new Date(y, m, 0));
    const db = createClient();
    Promise.all([
      db.from("expenses").select("amount").gte("spent_on", start).lte("spent_on", end),
      db.from("budgets").select("amount").eq("month", start).maybeSingle(),
      db.from("savings_goals").select("target,saved"),
      db.from("tasks").select("id", { count: "exact", head: true }).eq("done", true).gte("task_date", addDays(today, -6)).lte("task_date", today),
    ]).then(([e, b, sg, tk]) => {
      const spent = (e.data ?? []).reduce((n, x) => n + Number(x.amount), 0);
      const goals = sg.data ?? [];
      setS({ spent, budget: Number(b.data?.amount ?? 0), saved: goals.reduce((n, x) => n + Number(x.saved), 0), target: goals.reduce((n, x) => n + Number(x.target), 0), tasks: tk.count ?? 0 });
    });
  }, []);
  return s;
}

/** Small outlined number tile at the top. */
function Stat({ label, value, icon }: { label: string; value: React.ReactNode; icon: React.ReactNode }) {
  return (
    <div className="bg-surface rounded-2xl shadow-card p-2.5 flex flex-col items-center text-center gap-1 min-w-0">
      <span className="text-[clamp(10px,3vw,12px)] font-bold leading-tight text-muted">{label}</span>
      <span className="flex items-center gap-1.5 min-w-0">
        {icon}
        <span className="font-number text-[clamp(1.1rem,5.4vw,1.6rem)] leading-none truncate">{value}</span>
      </span>
    </div>
  );
}

/** Big coloured link card: icon tile, title, one line, arrow. */
function NavCard({ href, bg, emoji, title, sub }: { href: string; bg: string; emoji: string; title: string; sub: string }) {
  return (
    <Link href={href} className="tap flex items-center gap-3 rounded-3xl shadow-card p-3 min-h-20 text-[#111]" style={{ background: bg }}>
      <span className="size-14 shrink-0 rounded-2xl bg-[#fffaf0] ring-2 ring-[#111] grid place-items-center text-[28px]" aria-hidden="true">{emoji}</span>
      <span className="flex-1 min-w-0 border-l-2 border-[#111] pl-3">
        <span className="block font-display font-extrabold text-lg leading-tight break-words">{title}</span>
        <span className="block text-sm font-semibold leading-snug break-words">{sub}</span>
      </span>
      <span className="size-10 shrink-0 rounded-full bg-[#fffaf0] ring-2 ring-[#111] grid place-items-center" aria-hidden="true"><Icon name="chevron" size={20} stroke={2.6} /></span>
    </Link>
  );
}

/** Progress tab: goals, money and reports together. */
export default function ProgressPage() {
  const simple = useAppMode() === "simple";
  const { goals } = useGoals();
  const { habits, stats, today } = useHabits();
  const money = useMoneySummary();

  // Habit completion over the last 7 days (only days each habit was planned).
  let due = 0, done = 0;
  for (let i = 0; i < 7; i++) {
    const d = addDays(today, -i);
    for (const h of habits) if (isDue(h.days, d)) { due++; if (stats[h.id]?.done.has(d)) done++; }
  }
  const weekPct = due ? Math.round((done / due) * 100) : 0;
  const best = habits.reduce((m, h) => Math.max(m, stats[h.id]?.current ?? 0), 0);
  const top = [...goals].sort((a, b) => Number(a.progress >= 100) - Number(b.progress >= 100) || b.progress - a.progress).slice(0, 1);
  const lead = top[0];
  const goalSub = !lead ? t("Write your first goal")
    : lead.target ? `${lead.title} · ${Number(lead.done ?? 0)} / ${Number(lead.target)}` : `${lead.title} · ${lead.progress}%`;
  const moneySub = !money ? "…" : money.target > 0 ? t("{x} saved so far", { x: inr(money.saved) })
    : money.budget > 0 ? t("{a} of {b} spent", { a: inr(money.spent), b: inr(money.budget) }) : t("{x} spent this month", { x: inr(money.spent) });

  return (
    <>
      <PageHeader avatar={!simple} fit title={t("Progress")} back={simple ? "/profile" : undefined} />

      <div className="grid grid-cols-3 gap-3 mb-6">
        <Stat label={t("Tasks done")} value={money ? money.tasks : "–"}
          icon={<span className="size-6 shrink-0 rounded-md bg-[#9be27a] ring-2 ring-[#111] grid place-items-center text-[#111]" aria-hidden="true"><Icon name="tick" size={14} stroke={3.2} /></span>} />
        <Stat label={t("Habit %")} value={weekPct}
          icon={<span className="size-6 shrink-0 rounded-full ring-[3px] ring-[#3b9eff] bg-field grid place-items-center" aria-hidden="true"><Icon name="tick" size={12} stroke={3.2} /></span>} />
        <Stat label={t("Best streak")} value={best} icon={<Icon name="flame" size={22} fill stroke={1.5} className="text-streak shrink-0" />} />
      </div>
      <p className="text-xs font-semibold text-muted -mt-3.5 mb-5 px-1">{t("Last 7 days")}</p>

      {money && money.budget > 0 && (
        <Card className="mb-6 flex flex-col gap-2">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-bold text-muted">{t("Spent this month")}</p>
              <p className="font-number text-2xl">{inr(money.spent)}</p>
            </div>
            <p className="text-sm font-semibold text-muted text-right">{t("of {x} budget", { x: inr(money.budget) })}</p>
          </div>
          <ProgressBar value={(money.spent / money.budget) * 100} label={t("Spent this month")} color={money.spent > money.budget ? "bg-bad" : "bg-[#9be27a]"} />
        </Card>
      )}

      <div className="flex flex-col gap-4">
        <NavCard href="/goals" bg="#d9c4ff" emoji="🎯" title={t("Goals")} sub={goalSub} />
        <NavCard href="/money" bg="#bff0a0" emoji="💰" title={t("Money & savings")} sub={moneySub} />
        <NavCard href="/reports" bg="#a8dcff" emoji="📊" title={t("Reports")} sub={t("See your week and month at a glance")} />
        <NavCard href="/review" bg="#ffc93c" emoji="🗓️" title={t("Weekly review")} sub={t("See the week, plan the next")} />
      </div>
    </>
  );
}
