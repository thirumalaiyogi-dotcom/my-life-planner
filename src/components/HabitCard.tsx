"use client";

import { useState } from "react";
import type { Habit } from "@/lib/types";
import { addDays, isDue, weekday, weekdayNames } from "@/lib/dates";
import { habitLook } from "@/lib/habitLook";
import { t } from "@/lib/t";
import CountSheet from "./CountSheet";

const WEEKS = 5;

/** Five weeks of check-ins as a grid (Monday first, today's column outlined). */
export function Heatmap({ habit, done, today, fg }: { habit: Habit; done: Set<string>; today: string; fg: string }) {
  const monday = addDays(today, -((weekday(today) + 6) % 7));
  const start = addDays(monday, -7 * (WEEKS - 1));
  const names = weekdayNames();
  const order = [1, 2, 3, 4, 5, 6, 0];
  const col = (weekday(today) + 6) % 7;
  return (
    <div className="grid grid-cols-7 gap-1.5" role="img" aria-label={t("Last {n} weeks", { n: WEEKS })}>
      {Array.from({ length: WEEKS * 7 }, (_, i) => {
        const d = addDays(start, Math.floor(i / 7) * 7 + (i % 7));
        const future = d > today;
        const ok = done.has(d);
        const planned = isDue(habit.days, d);
        return (
          <span key={d} title={d}
            className={`aspect-square rounded-md ${i % 7 === col ? "outline-2 outline-offset-1" : ""} ${future ? "opacity-30" : ""}`}
            style={{ background: ok ? fg : planned ? "color-mix(in srgb, var(--ink) 9%, transparent)" : "color-mix(in srgb, var(--ink) 4%, transparent)", outlineColor: i % 7 === col ? fg : undefined }} />
        );
      })}
      {order.map((d, i) => <span key={i} className={`text-center text-[11px] font-bold ${i === col ? "" : "text-faint"}`} style={i === col ? { color: fg } : undefined}>{names[d]}</span>)}
    </div>
  );
}

/** Big round "Mark done" button with a slowly turning ring of text. For counters it adds 1. */
export function BigDone({ habit, value, fg, onChange }: { habit: Habit; value: number; fg: string; onChange: (v: number) => void }) {
  const done = value >= habit.target;
  const counter = habit.target > 1;
  const label = done ? t("DONE") : counter ? t("TAP +1") : t("MARK DONE");
  const ring = Array(3).fill(label).join(" • ") + " • ";
  const [sheet, setSheet] = useState(false);
  function tap() {
    try { navigator.vibrate?.(done ? 10 : [15, 40, 25]); } catch {}
    onChange(counter ? (done ? 0 : value + 1) : done ? 0 : 1);
  }
  return (
    <div className="flex flex-col items-center gap-1.5 shrink-0">
      <button onClick={tap} aria-pressed={done}
        aria-label={counter ? t("Increase {x}", { x: habit.name }) : t(done ? "Mark {x} not done" : "Mark {x} done", { x: habit.name })}
        className="tap relative size-32 rounded-full grid place-items-center">
        <svg viewBox="0 0 120 120" className="absolute inset-0 size-full ring-spin" aria-hidden="true">
          <defs><path id={`ring-${habit.id}`} d="M60,60 m-50,0 a50,50 0 1,1 100,0 a50,50 0 1,1 -100,0" /></defs>
          <text fontSize="9" fontWeight="800" letterSpacing="1.5" fill={fg}><textPath href={`#ring-${habit.id}`}>{ring}</textPath></text>
        </svg>
        <span className={`size-20 rounded-full grid place-items-center shadow-[0_6px_0_rgba(0,0,0,0.08),0_10px_20px_rgba(0,0,0,0.08)] transition-colors ${done ? "pop text-white" : "bg-surface"}`}
          style={done ? { background: fg } : { color: fg }}>
          {counter && !done ? <span className="text-xl font-extrabold">{value}/{habit.target}</span>
            : <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>}
        </span>
      </button>
      {counter && (
        <button onClick={() => setSheet(true)} className="tap text-sm font-bold min-h-12 px-3 rounded-xl hover:bg-segment" style={{ color: fg }}>{t("Add many / type")}</button>
      )}
      {sheet && <CountSheet title={habit.name} value={value} target={habit.target} unit={habit.unit} onSave={onChange} onClose={() => setSheet(false)} />}
    </div>
  );
}

export default function HabitCard({ habit, index, done, today, value, current, onChange, onEdit, selected, onSelect }: {
  habit: Habit; index: number; done: Set<string>; today: string; value: number; current: number;
  onChange: (v: number) => void; onEdit: () => void; selected: boolean; onSelect: () => void;
}) {
  const look = habitLook(habit, index);
  const due = isDue(habit.days, today);
  const [open, setOpen] = useState(due);
  const monday = addDays(today, -((weekday(today) + 6) % 7));
  const thisWeek = [...done].filter((d) => d >= monday && d <= today).length;
  const finished = value >= habit.target;

  return (
    <div className={`rounded-3xl shadow-card overflow-hidden ${selected && open ? "ring-2" : ""}`} style={{ background: look.bg, ["--tw-ring-color" as string]: look.fg }}>
      <div className="flex items-center gap-3 p-3 bg-surface/70 rounded-3xl shadow-[0_4px_0_rgba(0,0,0,0.04)]">
        <span className="size-12 shrink-0 rounded-full grid place-items-center text-2xl" style={{ background: look.bg }} aria-hidden="true">{look.emoji}</span>
        <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex-1 min-w-0 text-left min-h-12">
          <span className={`block font-extrabold break-words ${finished ? "line-through opacity-60" : ""}`}>{habit.name}</span>
          <span className="block text-xs text-muted">
            {current > 0 ? `🔥 ${t("{n}-day streak", { n: current })}` : habit.days?.length ? habit.days.map((d) => weekdayNames()[d]).join(" · ") : t("Daily habit")}
          </span>
          {habit.cue && <span className="block text-xs font-semibold truncate" style={{ color: look.fg }}>↪ {t("after {x}", { x: habit.cue })}</span>}
        </button>
        <span className="shrink-0 rounded-2xl px-2.5 py-1 text-center leading-none hidden sm:block" style={{ background: look.bg, color: look.fg }}>
          <span className="block text-lg font-extrabold">{thisWeek}×</span>
          <span className="block text-[10px] font-bold uppercase tracking-wide">{t("this week")}</span>
        </span>
        <button onClick={onEdit} aria-label={t("Edit {x}", { x: habit.name })} className="tap size-12 -mr-1 shrink-0 rounded-full grid place-items-center text-faint hover:bg-segment">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" /></svg>
        </button>
      </div>
      {open && (
        <div className={`flex flex-wrap items-center justify-center gap-3 p-3 min-[360px]:gap-4 min-[360px]:p-4 ${index % 2 ? "flex-row-reverse" : ""}`}>
          <div className="flex-1 min-w-[11rem] max-w-64"><Heatmap habit={habit} done={done} today={today} fg={look.fg} /></div>
          {due ? <BigDone habit={habit} value={value} fg={look.fg} onChange={onChange} />
            : <span className="w-32 text-center text-sm font-bold text-muted">😌 {t("Rest day")}</span>}
          <button onClick={onSelect} aria-label={`${t("Month calendar & streaks")}: ${habit.name}`} className="tap basis-full min-h-12 rounded-2xl bg-surface/80 font-bold text-sm flex items-center justify-center gap-2" style={{ color: look.fg }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="16" rx="2" /><path d="M8 3v4M16 3v4M4 10h16" /></svg>
            {t("Month calendar & streaks")}
          </button>
        </div>
      )}
    </div>
  );
}
