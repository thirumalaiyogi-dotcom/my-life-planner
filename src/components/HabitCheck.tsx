"use client";

import type { Habit } from "@/lib/types";
import { t } from "@/lib/t";
import { haptic } from "@/lib/haptic";

/** One-tap check-in for yes/no habits; +/- counter for habits with a target above 1. */
export default function HabitCheck({ habit, value, onChange }: { habit: Habit; value: number; onChange: (v: number) => void }) {
  const done = value >= habit.target;
  if (habit.target <= 1) {
    return (
      <button onClick={() => { haptic(done ? "tap" : "success"); onChange(done ? 0 : 1); }} aria-pressed={done}
        aria-label={t(done ? "Mark {x} not done" : "Mark {x} done", { x: habit.name })}
        className={`tap size-12 shrink-0 rounded-full grid place-items-center border-2 transition-colors ${done ? "pop bg-good border-good text-white" : "bg-surface border-check hover:border-brand"}`}>
        {done && (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>
        )}
      </button>
    );
  }
  return (
    <div className="flex items-center gap-1 shrink-0">
      <button onClick={() => { haptic(); onChange(value - 1); }} disabled={value <= 0} aria-label={t("Decrease {x}", { x: habit.name })}
        className="tap size-11 rounded-full border-2 border-check bg-surface text-brand font-bold text-lg disabled:opacity-40">−</button>
      <span className={`min-w-12 text-center text-sm font-bold ${done ? "text-good" : "text-ink"}`}>
        {value}/{habit.target}
      </span>
      <button onClick={() => { haptic(value + 1 === habit.target ? "success" : "tap"); onChange(value + 1); }} aria-label={t("Increase {x}", { x: habit.name })}
        className={`tap size-11 rounded-full text-white font-bold text-lg ${done ? "bg-good" : "bg-brand"}`}>+</button>
    </div>
  );
}
