"use client";

import type { Habit } from "@/lib/types";

/** One-tap check-in for yes/no habits; +/- counter for habits with a target above 1. */
export default function HabitCheck({ habit, value, onChange }: { habit: Habit; value: number; onChange: (v: number) => void }) {
  const done = value >= habit.target;
  if (habit.target <= 1) {
    return (
      <button onClick={() => onChange(done ? 0 : 1)} aria-pressed={done}
        aria-label={done ? `Mark ${habit.name} not done` : `Mark ${habit.name} done`}
        className={`size-11 shrink-0 rounded-2xl grid place-items-center border-2 transition-colors ${done ? "pop bg-brand border-brand text-white" : "bg-white border-[#c9c6f5]"}`}>
        {done && (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>
        )}
      </button>
    );
  }
  return (
    <div className="flex items-center gap-1 shrink-0">
      <button onClick={() => onChange(value - 1)} disabled={value <= 0} aria-label={`Decrease ${habit.name}`}
        className="size-11 rounded-2xl border-2 border-[#c9c6f5] bg-white text-brand font-bold text-lg disabled:opacity-40">−</button>
      <span className={`min-w-12 text-center text-sm font-bold ${done ? "text-good" : "text-ink"}`}>
        {value}/{habit.target}
      </span>
      <button onClick={() => onChange(value + 1)} aria-label={`Increase ${habit.name}`}
        className="size-11 rounded-2xl bg-brand text-white font-bold text-lg">+</button>
    </div>
  );
}
