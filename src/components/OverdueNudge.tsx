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
  const cls = `${className} tap w-full min-h-12 px-4 rounded-2xl bg-warn-soft flex items-center gap-3 text-left`;
  const body = (
    <>
      <span aria-hidden="true">⏳</span>
      <span className="flex-1 min-w-0 text-[15px] font-semibold">{n === 1 ? t("1 overdue task") : t("{n} overdue tasks", { n })}</span>
      <span className="text-[15px] font-semibold text-brand">{t("See")} ›</span>
    </>
  );
  return onOpen ? <button type="button" onClick={onOpen} className={cls}>{body}</button>
    : <Link href="/planner?tab=upcoming" className={cls}>{body}</Link>;
}
