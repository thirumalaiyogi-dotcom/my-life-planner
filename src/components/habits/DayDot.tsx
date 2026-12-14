"use client";

import type { DayState } from "@/lib/habitStats";
import { t } from "@/lib/t";

/** One day of a habit: ✓ done (habit colour), ✕ missed (soft red), – rest day, dashed = today not done yet. */
export default function DayDot({ state, fg, size = "size-9" }: { state: DayState; fg: string; size?: string }) {
  const base = `${size} rounded-full grid place-items-center text-[13px] font-extrabold`;
  if (state === "done") return (
    <span className={`${base} text-white`} style={{ background: fg }}>
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>
    </span>
  );
  if (state === "missed") return <span className={`${base} bg-bad-soft text-bad`} aria-hidden="true">✕</span>;
  if (state === "open") return <span className={`${base} border-2 border-dashed`} style={{ borderColor: fg }} />;
  if (state === "rest") return <span className={`${base} text-faint`} aria-hidden="true">–</span>;
  return <span className={`${base} bg-segment opacity-50`} />;
}

export const STATE_LABEL: Record<DayState, string> = {
  done: "Done", missed: "Missed", open: "Not done yet", rest: "Rest day", future: "Upcoming", before: "Before this habit",
};

/** The small key under the week and month views. */
export function DayLegend({ fg }: { fg: string }) {
  const items: [DayState, string][] = [["done", "Done"], ["missed", "Missed"], ["rest", "Rest day"], ["open", "Today"]];
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
      {items.map(([s, l]) => <span key={s} className="flex items-center gap-1.5"><DayDot state={s} fg={fg} size="size-5" />{t(l)}</span>)}
    </div>
  );
}
