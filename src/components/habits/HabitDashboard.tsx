"use client";

import type { Habit } from "@/lib/types";
import { isDue } from "@/lib/dates";
import { mondayOf, rate } from "@/lib/habitStats";
import { Card } from "@/components/ui";
import { t } from "@/lib/t";

type Info = Record<string, { done: Set<string>; start: string }>;

/** Total / done / left tiles, today's ring, and this week's and this month's completion. */
export default function HabitDashboard({ habits, info, today }: { habits: Habit[]; info: Info; today: string }) {
  const due = habits.filter((h) => isDue(h.days, today));
  const done = due.filter((h) => info[h.id]?.done.has(today)).length;
  const pct = due.length ? Math.round((done / due.length) * 100) : 0;
  const week = rate(habits, info, mondayOf(today), today, today);
  const month = rate(habits, info, today.slice(0, 8) + "01", today, today);
  const c = 2 * Math.PI * 34;
  const full = due.length > 0 && done === due.length;
  const tiles: [string, number, string][] = [[t("Total"), habits.length, "var(--field)"], [t("Done"), done, "#9be27a"], [t("Left"), due.length - done, "#ff9d8f"]];

  return (
    <Card className="mb-4 flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <div className="grow basis-[11rem] min-w-0 grid grid-cols-3 gap-1.5 min-[380px]:gap-2">
          {tiles.map(([l, n, bg], i) => (
            <div key={l} className="fitbox rounded-2xl shadow-card px-1 py-2 text-center" style={{ background: bg, color: i ? "#111" : "var(--ink)" }}>
              <p className="text-[min(0.72rem,17cqi)] font-bold leading-tight whitespace-nowrap">{l}</p>
              <p className="font-number text-[1.7rem] leading-tight tabular-nums">{n}</p>
            </div>
          ))}
        </div>
        <svg viewBox="0 0 84 84" role="img" aria-label={t("{n}% done today", { n: pct })} className="size-[5.2rem] shrink-0">
          <circle cx="42" cy="42" r="34" fill="none" stroke="var(--outline)" strokeWidth="13" />
          <circle cx="42" cy="42" r="34" fill="none" stroke="var(--segment)" strokeWidth="8.5" />
          <circle cx="42" cy="42" r="34" fill="none" stroke="var(--good)" strokeWidth="8.5" strokeLinecap="round"
            strokeDasharray={`${(pct / 100) * c} ${c}`} transform="rotate(-90 42 42)" style={{ transition: "stroke-dasharray 600ms cubic-bezier(0.32,0.72,0,1)" }} />
          <text x="42" y="36" textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--ink)">{t("Today")}</text>
          <text x="42" y="54" textAnchor="middle" fontSize="18" fill="var(--ink)" style={{ fontFamily: "var(--font-number)" }}>{pct}%</text>
        </svg>
      </div>
      <p className="font-display font-bold leading-snug">
        {due.length === 0 ? t("Rest day for all habits") : full ? t("All habits done!") : t("{a} of {b} done", { a: done, b: due.length })}
      </p>
      <div className="@container"><div className="grid grid-cols-1 @min-[17rem]:grid-cols-2 gap-2.5">
        {([[t("This week"), week], [t("This month"), month]] as const).map(([l, r]) => (
          <div key={l} className="flex flex-col gap-1.5">
            <div className="flex justify-between items-baseline gap-1 text-sm"><span className="font-semibold truncate">{l}</span>
              <span className="font-number tabular-nums">{r.pct}%</span></div>
            <div className="h-3 rounded-full bg-segment ring-2 ring-[color:var(--outline)] overflow-hidden" role="progressbar" aria-label={l} aria-valuenow={r.pct} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full bg-good rounded-full transition-[width] duration-500" style={{ width: `${r.pct}%` }} />
            </div>
          </div>
        ))}
      </div></div>
    </Card>
  );
}
