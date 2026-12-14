"use client";

import { useState } from "react";
import type { Habit } from "@/lib/types";
import { addDays, formatLong, isDue, weekday, weekdayNames } from "@/lib/dates";
import { dayState, mondayOf } from "@/lib/habitStats";
import { habitLook } from "@/lib/habitLook";
import DayDot, { DayLegend, STATE_LABEL } from "./DayDot";
import { Card } from "@/components/ui";
import { haptic } from "@/lib/haptic";
import { locale, t } from "@/lib/t";

type Info = Record<string, { done: Set<string>; start: string }>;

/**
 * Every habit across one week (Mon–Sun). Tap a day to mark it done or not done, including past days.
 * ‹ › goes to earlier weeks.
 */
export default function HabitWeek({ habits, info, today, onSet }: {
  habits: Habit[]; info: Info; today: string; onSet: (h: Habit, date: string, done: boolean) => void;
}) {
  const [start, setStart] = useState(() => mondayOf(today));
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const names = weekdayNames();
  const short = (d: string) => new Date(d + "T00:00").toLocaleDateString(locale(), { day: "numeric", month: "short" });
  const thisWeek = start === mondayOf(today);
  const btn = "tap size-11 rounded-full grid place-items-center text-brand hover:bg-brand-soft disabled:opacity-30";

  return (
    <Card className="mb-3 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <button onClick={() => setStart((s) => addDays(s, -7))} aria-label={t("Previous week")} className={btn}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
        </button>
        <div className="text-center min-w-0">
          <h2 className="font-bold leading-tight">{thisWeek ? t("This week") : t("Week")}</h2>
          <p className="text-xs text-muted">{short(days[0])} – {short(days[6])}</p>
        </div>
        <button onClick={() => setStart((s) => addDays(s, 7))} disabled={thisWeek} aria-label={t("Next week")} className={btn}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-faint" aria-hidden="true">
        {days.map((d) => <span key={d} className={d === today ? "text-brand font-bold" : ""}>{names[weekday(d)]}<br />{Number(d.slice(8))}</span>)}
      </div>

      <ul className="flex flex-col">
        {habits.map((h, i) => {
          const s = info[h.id]; if (!s) return null;
          const look = habitLook(h, i);
          const planned = days.filter((d) => d <= today && d >= s.start && isDue(h.days, d)).length;
          const got = days.filter((d) => s.done.has(d)).length;
          return (
            <li key={h.id} className="py-2 border-t border-line first:border-t-0">
              <div className="flex items-center gap-2 mb-1.5 min-w-0">
                <span aria-hidden="true">{look.emoji}</span>
                <span className="flex-1 min-w-0 text-sm font-semibold truncate">{h.name}</span>
                <span className="text-xs text-muted tabular-nums shrink-0">{got}/{planned}</span>
              </div>
              <div className="grid grid-cols-7 gap-1 justify-items-center">
                {days.map((d) => {
                  const st = dayState(h, s.done, s.start, d, today);
                  const can = d <= today;
                  return (
                    <button key={d} type="button" disabled={!can}
                      onClick={() => { haptic(st === "done" ? "tap" : "success"); onSet(h, d, st !== "done"); }}
                      aria-label={`${h.name}, ${formatLong(d)}: ${t(STATE_LABEL[st])}`} aria-pressed={st === "done"}
                      className="tap h-11 w-full max-w-11 grid place-items-center rounded-full disabled:cursor-default">
                      <DayDot state={st} fg={look.fg} size="size-8 min-[380px]:size-9" />
                    </button>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ul>
      <DayLegend fg="var(--brand)" />
      <p className="text-xs text-muted">{t("Tap any past day to fix a missed check-in.")}</p>
    </Card>
  );
}
