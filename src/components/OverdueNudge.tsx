"use client";

import Link from "next/link";
import { useOverdueCount } from "@/hooks/useUpcoming";
import { t } from "@/lib/t";

/**
 * One quiet line when one-time tasks from earlier days are still open: "⏳ 3 overdue tasks · See".
 * It opens Plan › Upcoming, where they can be moved to today, ticked or rescheduled (one place for them).
 */
export default function OverdueNudge({ today, onOpen, ver = 0, className = "" }: { today: string; onOpen?: () => void; ver?: number; className?: string }) {
  const n = useOverdueCount(today, ver);
  if (!n) return null;
  const cls = `${className} tap w-full min-h-12 pl-3 pr-1.5 py-1.5 rounded-full bg-surface shadow-card flex items-center gap-2.5 text-left`;
  const body = (
    <>
      <span aria-hidden="true" className="size-7 rounded-full bg-bad text-white grid place-items-center font-bold shrink-0">!</span>
      <span className="flex-1 min-w-0 text-[15px] font-semibold">{n === 1 ? t("1 overdue task") : t("{n} overdue tasks", { n })}</span>
      <span className="rounded-full bg-mustard text-[#111] ring-2 ring-[#111] px-3 py-1.5 text-sm font-bold shrink-0">{t("See")} ›</span>
    </>
  );
  return onOpen ? <button type="button" onClick={onOpen} className={cls}>{body}</button>
    : <Link href="/planner?tab=upcoming" className={cls}>{body}</Link>;
}
