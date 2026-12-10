"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useGoals } from "@/hooks/useGoals";
import { useHabits } from "@/hooks/useHabits";
import { addDays, isDue, toISODate, todayISO } from "@/lib/dates";
import { inr } from "@/lib/money";
import { Card, EmptyState, LoadingRows, PageHeader, ProgressBar, SectionTitle } from "@/components/ui";
import Icon from "@/components/Icon";
import { t } from "@/lib/t";
import { useAppMode } from "@/lib/mode";

const link = "tap text-sm font-bold text-brand min-h-12 px-3 -mr-3 rounded-xl grid place-items-center hover:bg-brand-soft";

/** This month's spending, budget and savings, in one glance. */
function useMoneySummary() {
  const [s, setS] = useState<{ spent: number; budget: number; saved: number; target: number } | null>(null);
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
    ]).then(([e, b, sg]) => {
      const spent = (e.data ?? []).reduce((n, x) => n + Number(x.amount), 0);
      const goals = sg.data ?? [];
      setS({ spent, budget: Number(b.data?.amount ?? 0), saved: goals.reduce((n, x) => n + Number(x.saved), 0), target: goals.reduce((n, x) => n + Number(x.target), 0) });
    });
  }, []);
  return s;
}

/** Progress tab: goals, money and reports together. */
export default function ProgressPage() {
  const simple = useAppMode() === "simple";
  const { goals, loading } = useGoals();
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
  const top = [...goals].sort((a, b) => Number(a.progress >= 100) - Number(b.progress >= 100) || b.progress - a.progress).slice(0, 4);

  return (
    <>
      <PageHeader title={t("Progress")} back={simple ? "/profile" : undefined} />

      <div className="grid grid-cols-2 gap-3 mb-6">
        <Card className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-muted">{t("Habits this week")}</span>
          <span className="text-3xl font-extrabold">{weekPct}%</span>
          <ProgressBar value={weekPct} label={t("Habits this week")} color={weekPct >= 80 ? "bg-good" : "bg-brand"} />
        </Card>
        <Card className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-muted">{t("Best streak now")}</span>
          <span className="text-3xl font-extrabold flex items-center gap-1.5">{best}<Icon name="flame" size={22} fill stroke={1.5} className="text-streak" /></span>
          <span className="text-sm text-muted">{t("days in a row")}</span>
        </Card>
      </div>

      <section className="mb-6">
        <SectionTitle icon="target" title={t("Goals")} action={<Link href="/goals" className={link}>{t("See all")}</Link>} />
        <Card>
          {loading ? <LoadingRows rows={2} /> : top.length === 0 ? (
            <EmptyState icon="target" title={t("No goals yet.")} text={t("Write one goal, like “Score 90 in maths” or “Save ₹5,000”.")}
              action={<Link href="/goals" className="tap mt-1 h-12 px-5 rounded-xl bg-brand-soft text-brand font-bold grid place-items-center">{t("Add a goal")}</Link>} />
          ) : (
            <ul className="flex flex-col gap-4">
              {top.map((g) => (
                <li key={g.id} className="flex flex-col gap-1.5">
                  <div className="flex justify-between gap-2">
                    <span className="font-semibold min-w-0 break-words">{g.title}</span>
                    <span className={`shrink-0 font-bold ${g.progress >= 100 ? "text-good" : "text-muted"}`}>{g.target ? `${Number(g.done ?? 0)}/${Number(g.target)}` : `${g.progress}%`}</span>
                  </div>
                  <ProgressBar value={g.progress} label={g.title} color={g.progress >= 100 ? "bg-good" : "bg-brand"} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>

      <section className="mb-6">
        <SectionTitle icon="wallet" title={t("Money & savings")} action={<Link href="/money" className={link}>{t("Open")}</Link>} />
        <Link href="/money" className="tap block">
          <Card className="flex flex-col gap-3">
            {!money ? <div className="skel h-16" /> : (
              <>
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-muted">{t("Spent this month")}</p>
                    <p className="text-2xl font-extrabold">{inr(money.spent)}</p>
                  </div>
                  {money.budget > 0 && <p className="text-sm text-muted text-right">{t("of {x} budget", { x: inr(money.budget) })}</p>}
                </div>
                {money.budget > 0 && <ProgressBar value={(money.spent / money.budget) * 100} label={t("Spent this month")} color={money.spent > money.budget ? "bg-bad" : "bg-brand"} />}
                {money.target > 0 && (
                  <p className="text-sm text-muted border-t border-line pt-3">
                    <span className="font-semibold text-ink">{t("Savings")}:</span> {inr(money.saved)} / {inr(money.target)}
                  </p>
                )}
              </>
            )}
          </Card>
        </Link>
      </section>

      <Link href="/review" className="tap flex items-center gap-4 rounded-3xl bg-surface shadow-card p-4 min-h-20 mb-3">
        <span className="size-11 rounded-2xl grid place-items-center shrink-0 bg-brand-soft text-2xl" aria-hidden="true">🗓️</span>
        <span className="flex-1 min-w-0"><span className="block font-semibold">{t("Weekly review")}</span><span className="block text-sm text-muted">{t("See the week, plan the next")}</span></span>
        <Icon name="chevron" className="text-faint shrink-0" />
      </Link>
      <Link href="/reports" className="tap flex items-center gap-4 rounded-3xl bg-surface shadow-card p-4 min-h-20">
        <span className="size-12 shrink-0 rounded-2xl bg-brand-soft text-brand grid place-items-center"><Icon name="trend" size={22} /></span>
        <span className="flex-1 min-w-0">
          <span className="block font-bold">{t("Reports")}</span>
          <span className="block text-sm text-muted">{t("See your week and month at a glance")}</span>
        </span>
        <Icon name="chevron" className="text-faint shrink-0" />
      </Link>
    </>
  );
}
