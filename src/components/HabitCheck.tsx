"use client";

import type { Habit } from "@/lib/types";
import { t } from "@/lib/t";
import { haptic } from "@/lib/haptic";

const Tick = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
);

/**
 * One round control per habit, so every row lines up.
 * Yes/no habits: tap to tick. Counter habits: a ring fills as you tap +1;
 * once full it turns into a tick, and tapping it opens the count sheet (to fix or undo).
 */
export default function HabitCheck({ habit, value, onChange, onOpenCount }: {
  habit: Habit; value: number; onChange: (v: number) => void; onOpenCount?: () => void;
}) {
  const done = value >= habit.target;
  const base = "tap size-12 -mr-1.5 shrink-0 grid place-items-center rounded-full";

  if (habit.target <= 1) {
    return (
      <button onClick={() => { haptic(done ? "tap" : "success"); onChange(done ? 0 : 1); }} aria-pressed={done}
        aria-label={t(done ? "Mark {x} not done" : "Mark {x} done", { x: habit.name })} className={base}>
        <span className={`size-9 rounded-full grid place-items-center transition-colors ${done ? "pop bg-good text-white" : "border-[1.5px] border-check hover:border-good"}`}>
          {done && <Tick />}
        </span>
      </button>
    );
  }

  const r = 16.5, c = 2 * Math.PI * r, pct = Math.min(1, value / habit.target);
  return (
    <button
      onClick={() => {
        if (done && onOpenCount) { onOpenCount(); return; }
        haptic(value + 1 === habit.target ? "success" : "tap"); onChange(value + 1);
      }}
      aria-label={done ? t("Enter count for {x}", { x: habit.name }) : t("Increase {x}", { x: habit.name }) + ` (${value}/${habit.target})`}
      className={base}>
      {done ? (
        <span className="pop size-9 rounded-full grid place-items-center bg-good text-white"><Tick /></span>
      ) : (
        <span className="relative size-9 grid place-items-center text-brand">
          <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" aria-hidden="true">
            <circle cx="18" cy="18" r={r} fill="none" stroke="var(--segment)" strokeWidth="3" />
            <circle cx="18" cy="18" r={r} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"
              strokeDasharray={c} strokeDashoffset={c * (1 - pct)} className="transition-[stroke-dashoffset] duration-500" />
          </svg>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        </span>
      )}
    </button>
  );
}
