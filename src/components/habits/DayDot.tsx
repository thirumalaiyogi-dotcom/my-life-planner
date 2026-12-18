"use client";

import type { DayState } from "@/lib/habitStats";
import { t } from "@/lib/t";

/** One day of a habit: ✓ done (habit colour), ✕ missed (soft red), – rest day, dashed = today not done yet. */
export default function DayDot({ state, fg, size = "size-9", square }: { state: DayState; fg: string; size?: string; /** Boxed look (week table, habit rows). */ square?: boolean }) {
  if (square) return <DayBox state={state} size={size} />;
  const base = `${size} rounded-full grid place-items-center text-[13px] font-extrabold`;
  if (state === "done") return (
    <span className={`${base} text-white`} style={{ background: fg }}>
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>
    </span>
  );
  if (state === "missed") return <span className={`${base} bg-bad-soft text-bad`} aria-hidden="true">✕</span>;
  if (state === "open") return <span className={`${base} border-2 border-dashed`} style={{ borderColor: fg }} />;
  if (state === "rest") return <span className={`${base} text-faint`} aria-hidden="true">–</span>;
  if (state === "frozen") return <span className={`${base} bg-[#cdeaff] text-[12px]`} aria-hidden="true">❄️</span>;
  return <span className={`${base} bg-segment opacity-50`} />;
}

export const STATE_LABEL: Record<DayState, string> = {
  done: "Done", missed: "Missed", open: "Not done yet", rest: "Rest day", frozen: "Streak freeze", future: "Upcoming", before: "Before this habit",
};

/** The small key under the week and month views. */
export function DayLegend({ fg, square }: { fg: string; square?: boolean }) {
  const items: [DayState, string][] = [["done", "Done"], ["missed", "Missed"], ["rest", "Rest day"], ["frozen", "Streak freeze"], ["open", "Today"]];
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
      {items.map(([s, l]) => <span key={s} className="flex items-center gap-1.5"><DayDot state={s} fg={fg} size="size-5" square={square} />{t(l)}</span>)}
    </div>
  );
}

/** Square Neo Brutalism box: green ✓ done, red ✕ missed, hatched rest day, dashed today / upcoming. */
function DayBox({ state, size }: { state: DayState; size: string }) {
  const base = `${size} rounded-[22%] grid place-items-center`;
  if (state === "done") return (
    <span className={`${base} bg-good text-white ring-2 ring-[color:var(--outline)]`}>
      <svg width="62%" height="62%" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>
    </span>
  );
  if (state === "missed") return (
    <span className={`${base} bg-field text-bad ring-2 ring-[color:var(--outline)]`} aria-hidden="true">
      <svg width="58%" height="58%" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
    </span>
  );
  if (state === "rest") return <span className={`${base} ring-2 ring-[color:var(--outline)]/50`} style={{ background: "repeating-linear-gradient(135deg, var(--segment) 0 4px, color-mix(in srgb, var(--ink) 18%, transparent) 4px 6px)" }} aria-hidden="true" />;
  if (state === "frozen") return <span className={`${base} bg-[#cdeaff] ring-2 ring-[color:var(--outline)] text-[0.7em] leading-none`} aria-hidden="true">❄️</span>;
  if (state === "open") return <span className={`${base} border-2 border-dashed border-[color:var(--outline)] bg-field`} />;
  return <span className={`${base} border-2 border-dashed border-[color:var(--outline)]/35`} />;
}
