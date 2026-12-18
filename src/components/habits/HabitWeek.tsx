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
  const btn = "tap size-11 rounded-full grid place-items-center bg-surface shadow-card disabled:opacity-40";

  // Share of planned habits done on each day (only days up to today).
  const daily = days.map((d) => {
    if (d > today) return null;
    const list = habits.filter((h) => info[h.id] && d >= info[h.id].start && isDue(h.days, d));
    return list.length ? Math.round((list.filter((h) => info[h.id].done.has(d)).length / list.length) * 100) : null;
  });
  const cols = "grid grid-cols-[2.5rem_repeat(7,minmax(0,1fr))] gap-x-1";

  return (
    <div className="mb-4 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <button onClick={() => setStart((s) => addDays(s, -7))} aria-label={t("Previous week")} className={btn}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
        </button>
        <div className="text-center min-w-0 rounded-full bg-surface shadow-card px-4 py-1.5">
          <h2 className="font-bold leading-tight">📅 {thisWeek ? t("This week") : t("Week")}</h2>
          <p className="text-xs text-muted font-semibold">{short(days[0])} – {short(days[6])}</p>
        </div>
        <button onClick={() => setStart((s) => addDays(s, 7))} disabled={thisWeek} aria-label={t("Next week")} className={btn}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
        </button>
      </div>

      <Card className="!p-0 overflow-hidden">
        <div className={`${cols} items-end px-2.5 pt-3 pb-2 border-b-[2.5px] border-[color:var(--outline)]`} aria-hidden="true">
          <span />
          {days.map((d) => (
            <span key={d} className={`text-center leading-tight rounded-t-lg py-1 ${d === today ? "bg-mustard text-[#111]" : ""}`}>
              <span className="block text-[11px] font-bold">{names[weekday(d)]}</span>
              <span className="block font-number text-sm">{Number(d.slice(8))}</span>
            </span>
          ))}
        </div>
        <ul>
          {habits.map((h, i) => {
            const s = info[h.id]; if (!s) return null;
            const look = habitLook(h, i);
            return (
              <li key={h.id} className={`${cols} items-center px-2.5 pt-2 pb-1.5 border-b-2 border-[color:var(--outline)]/25`}>
                <span className="col-span-full flex items-baseline gap-2 min-w-0 pl-0.5 mb-0.5">
                  <span className="text-sm font-bold leading-tight truncate">{h.name}</span>
                  {h.cue && <span className="text-[11px] text-muted truncate">{t("after {x}", { x: h.cue })}</span>}
                </span>
                <span className="size-9 rounded-xl grid place-items-center text-lg ring-2 ring-[color:var(--outline)]" style={{ background: look.bg }} aria-hidden="true">{look.emoji}</span>
                {days.map((d) => {
                  const st = dayState(h, s.done, s.start, d, today);
                  const can = d <= today;
                  return (
                    <button key={d} type="button" disabled={!can}
                      onClick={() => { haptic(st === "done" ? "tap" : "success"); onSet(h, d, st !== "done"); }}
                      aria-label={`${h.name}, ${formatLong(d)}: ${t(STATE_LABEL[st])}`} aria-pressed={st === "done"}
                      className={`tap h-11 w-full grid place-items-center disabled:cursor-default ${d === today ? "bg-mustard/35" : ""}`}>
                      <DayDot state={st} fg={look.fg} size="size-8" square />
                    </button>
                  );
                })}
              </li>
            );
          })}
        </ul>
        <div className={`${cols} items-center px-2.5 py-2.5 bg-mustard text-[#111]`}>
          <span className="font-display font-bold text-center" aria-label={t("Daily %")}>%</span>
          {daily.map((p, i) => <span key={i} className="text-center font-number text-[11px] min-[400px]:text-[13px] tabular-nums">{p == null ? "–" : `${p}%`}</span>)}
        </div>
      </Card>
      <DayLegend fg="var(--good)" square />
      <p className="text-xs text-muted">{t("Tap any past day to fix a missed check-in.")}</p>
    </div>
  );
}
