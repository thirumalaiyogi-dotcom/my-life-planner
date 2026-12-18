"use client";

import { useState } from "react";
import type { Habit } from "@/lib/types";
import { addDays, formatLong, isDue, weekdayNames } from "@/lib/dates";
import { dayState, mondayOf } from "@/lib/habitStats";
import { habitLook } from "@/lib/habitLook";
import { haptic } from "@/lib/haptic";
import { t } from "@/lib/t";
import CountSheet from "@/components/CountSheet";
import DayDot, { STATE_LABEL } from "./DayDot";

/**
 * One habit for today: emoji tile, name + cue, streak, a big round check (or count ring) and this week's boxes.
 * Tapping the name opens the month calendar; the pencil edits the habit.
 */
export default function HabitRow({ habit, index, done, start, today, value, current, onChange, onEdit, onOpen }: {
  habit: Habit; index: number; done: Set<string>; start: string; today: string; value: number; current: number;
  onChange: (v: number) => void; onEdit: () => void; onOpen: () => void;
}) {
  const look = habitLook(habit, index);
  const due = isDue(habit.days, today);
  const finished = value >= habit.target;
  const counter = habit.target > 1;
  const [sheet, setSheet] = useState(false);
  const monday = mondayOf(today);
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const names = weekdayNames();

  function tap() {
    if (counter && finished) { setSheet(true); return; }
    haptic(finished ? "tap" : counter && value + 1 < habit.target ? "tap" : "success");
    onChange(counter ? value + 1 : finished ? 0 : 1);
  }
  const r = 24, c = 2 * Math.PI * r, pct = Math.min(1, value / habit.target);

  return (
    <div className="@container item-in bg-surface shadow-card rounded-3xl p-3 flex flex-col gap-2.5">
      <div className="flex items-center gap-2.5">
        <span className="size-[50px] shrink-0 rounded-2xl grid place-items-center text-[26px] ring-[2.5px] ring-[color:var(--outline)]" style={{ background: look.bg }} aria-hidden="true">{look.emoji}</span>
        {/* Name gets the whole middle; the streak sits on the small line under it, so nothing is squeezed. */}
        <button onClick={onOpen} aria-label={`${t("Month calendar & streaks")}: ${habit.name}`} className="fitbox tap flex-1 min-w-0 text-left min-h-12 flex flex-col justify-center gap-0.5">
          <span className={`font-display font-bold text-[min(1.05rem,15cqi)] leading-snug ${finished ? "text-muted" : ""}`}>{habit.name}</span>
          <span className="flex items-center gap-1.5 min-w-0">
            {current > 0 && (
              <span className="shrink-0 rounded-full bg-mustard text-[#111] ring-2 ring-[color:var(--outline)] px-1.5 font-number text-[12px] leading-5" aria-label={t("{n}-day streak", { n: current })}>🔥{current}</span>
            )}
            <span className="min-w-0 text-xs font-semibold text-muted truncate">
              {habit.cue ? t("after {x}", { x: habit.cue }) : habit.days?.length ? habit.days.map((d) => names[d]).join(" · ") : counter ? `${value}/${habit.target}${habit.unit ? ` ${habit.unit}` : ""}` : t("Daily habit")}
            </span>
          </span>
        </button>
        {due ? (
          <button onClick={tap} aria-pressed={finished}
            aria-label={counter ? (finished ? t("Enter count for {x}", { x: habit.name }) : t("Increase {x}", { x: habit.name }) + ` (${value}/${habit.target})`) : t(finished ? "Mark {x} not done" : "Mark {x} done", { x: habit.name })}
            className="tap size-[56px] shrink-0 rounded-full grid place-items-center">
            {finished ? (
              <span className="pop size-[52px] rounded-full grid place-items-center bg-good text-white ring-[2.5px] ring-[color:var(--outline)] shadow-[3px_3px_0_var(--hard)]">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
              </span>
            ) : counter ? (
              <span className="relative size-[52px] grid place-items-center">
                <svg viewBox="0 0 56 56" className="absolute inset-0 -rotate-90" aria-hidden="true">
                  <circle cx="28" cy="28" r={r} fill="var(--field)" stroke="var(--outline)" strokeWidth="9" />
                  <circle cx="28" cy="28" r={r} fill="none" stroke="var(--segment)" strokeWidth="5" />
                  <circle cx="28" cy="28" r={r} fill="none" stroke="var(--good)" strokeWidth="5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} className="transition-[stroke-dashoffset] duration-500" />
                </svg>
                <span className="relative font-number text-[13px] tabular-nums">{value}/{habit.target}</span>
              </span>
            ) : (
              <span className="size-[52px] rounded-full bg-field ring-[2.5px] ring-[color:var(--outline)]" />
            )}
          </button>
        ) : <span className="shrink-0 text-xs font-bold text-muted px-1">😌 {t("Rest day")}</span>}
      </div>
      <div className="flex items-center gap-1.5">
      <div className="flex-1 min-w-0 grid grid-cols-7 gap-1.5 pl-1">
        {week.map((d) => {
          const st = dayState(habit, done, start, d, today);
          return (
            <span key={d} className="flex flex-col items-center gap-0.5 min-w-0" title={`${formatLong(d)}: ${t(STATE_LABEL[st])}`}>
              <DayDot state={st} fg={look.fg} size="size-3.5 shrink-0" square />
              <span className={`text-[10.5px] leading-none whitespace-nowrap ${d === today ? "font-bold" : "text-muted font-semibold"}`}>{names[new Date(d + "T00:00").getDay()]}</span>
            </span>
          );
        })}
      </div>
        <button onClick={onEdit} aria-label={t("Edit {x}", { x: habit.name })} className="tap size-9 -my-1.5 -mr-1 shrink-0 rounded-full grid place-items-center text-muted">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" /></svg>
        </button>
      </div>
      {sheet && <CountSheet title={habit.name} value={value} target={habit.target} unit={habit.unit} onSave={onChange} onClose={() => setSheet(false)} />}
    </div>
  );
}
