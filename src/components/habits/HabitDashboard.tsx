"use client";

import type { Habit } from "@/lib/types";
import { isDue } from "@/lib/dates";
import { mondayOf, rate } from "@/lib/habitStats";
import { Card, ProgressBar } from "@/components/ui";
import { t } from "@/lib/t";

type Info = Record<string, { done: Set<string>; start: string }>;

/** Today's ring plus total / done / left, and this week's and this month's completion. */
export default function HabitDashboard({ habits, info, today }: { habits: Habit[]; info: Info; today: string }) {
  const due = habits.filter((h) => isDue(h.days, today));
  const done = due.filter((h) => info[h.id]?.done.has(today)).length;
  const pct = due.length ? Math.round((done / due.length) * 100) : 0;
  const week = rate(habits, info, mondayOf(today), today, today);
  const month = rate(habits, info, today.slice(0, 8) + "01", today, today);
  const c = 2 * Math.PI * 34;
  const full = due.length > 0 && done === due.length;
  const tiles: [string, number][] = [[t("Total habits"), habits.length], [t("Done today"), done], [t("Left today"), due.length - done]];

  return (
    <Card className="mb-3 flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <svg viewBox="0 0 84 84" role="img" aria-label={t("{n}% done today", { n: pct })} className="size-20 shrink-0">
          <circle cx="42" cy="42" r="34" fill="none" stroke="var(--segment)" strokeWidth="10" />
          <circle cx="42" cy="42" r="34" fill="none" stroke={full ? "var(--good)" : "var(--brand)"} strokeWidth="10" strokeLinecap="round"
            strokeDasharray={`${(pct / 100) * c} ${c}`} transform="rotate(-90 42 42)" style={{ transition: "stroke-dasharray 600ms cubic-bezier(0.32,0.72,0,1)" }} />
          <text x="42" y="48" textAnchor="middle" fontSize="18" fontWeight="800" fill="var(--ink)">{pct}%</text>
        </svg>
        <div className="flex-1 min-w-0">
          <p className="text-sm text-muted font-semibold">{t("Today")}</p>
          <p className="text-xl font-extrabold leading-snug">
            {due.length === 0 ? t("Rest day for all habits") : full ? t("All habits done!") : t("{a} of {b} done", { a: done, b: due.length })}
          </p>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {tiles.map(([l, n]) => (
          <div key={l} className="rounded-2xl bg-segment px-2 py-2.5 text-center">
            <p className="text-xl font-extrabold tabular-nums">{n}</p>
            <p className="text-xs text-muted leading-tight">{l}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {([[t("This week"), week], [t("This month"), month]] as const).map(([l, r]) => (
          <div key={l} className="flex flex-col gap-1.5">
            <div className="flex justify-between text-sm"><span className="font-semibold">{l}</span>
              <span className="text-muted tabular-nums">{r.pct}% · {t("{a} of {b} done", { a: r.done, b: r.due })}</span></div>
            <ProgressBar value={r.pct} label={l} color="bg-good" />
          </div>
        ))}
      </div>
    </Card>
  );
}
