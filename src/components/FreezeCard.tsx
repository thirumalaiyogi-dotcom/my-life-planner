"use client";

import { useState } from "react";
import { addDays, isDue } from "@/lib/dates";
import { FREEZES_PER_MONTH, isFrozen } from "@/lib/freeze";
import { useToast } from "@/components/Toast";
import { haptic } from "@/lib/haptic";
import { locale, t } from "@/lib/t";
import type { Habit } from "@/lib/types";

type Info = Record<string, { done: Set<string>; start: string }>;

/**
 * Shows when a habit that was going got missed yesterday (or the day before):
 * one tap marks that day as a rest day for every habit, so the streaks carry on.
 */
export default function FreezeCard({ habits, info, today, freezes, onFreeze }: {
  habits: Habit[]; info: Info; today: string;
  freezes: { day: string; created_at: string }[];
  onFreeze: (day: string) => Promise<string | null>;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [hidden, setHidden] = useState<string | null>(null);
  const month = today.slice(0, 7);
  const left = Math.max(0, FREEZES_PER_MONTH - freezes.filter((f) => f.created_at.slice(0, 7) === month).length);

  // The latest of the last 2 days where some habit with a run going was planned and missed.
  let day: string | null = null;
  let hurt = 0;
  for (const d of [addDays(today, -1), addDays(today, -2)]) {
    if (isFrozen(d)) continue;
    const n = habits.filter((h) => {
      const x = info[h.id];
      if (!x || d < x.start || x.done.has(d) || !isDue(h.days, d)) return false;
      for (let i = 1; i <= 7; i++) if (x.done.has(addDays(d, -i))) return true;
      return false;
    }).length;
    if (n) { day = d; hurt = n; break; }
  }
  if (!day || hidden === day) return null;

  const when = day === addDays(today, -1) ? t("Yesterday") : new Date(day + "T00:00").toLocaleDateString(locale(), { weekday: "long" });

  async function freeze() {
    if (!day) return;
    setBusy(true);
    const err = await onFreeze(day);
    setBusy(false);
    if (err) { toast(err.includes("left") ? t("No freezes left this month") : err, "info"); return; }
    haptic("success");
    toast(t("Streak saved! {d} is now a rest day.", { d: when }));
  }

  return (
    <div className="mb-4 rounded-3xl bg-[#cdeaff] text-[#111] shadow-card p-4 flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <span className="size-12 shrink-0 rounded-2xl bg-[#fffaf0] ring-2 ring-[#111] grid place-items-center text-2xl" aria-hidden="true">❄️</span>
        <div className="flex-1 min-w-0">
          <p className="font-display font-extrabold leading-snug">{t("{d} was missed", { d: when })}</p>
          <p className="text-sm font-semibold leading-snug">
            {t("Use a streak freeze to keep {n} streaks going.", { n: hurt })} · {t("{n} left this month", { n: left })}
          </p>
        </div>
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={() => setHidden(day)} className="tap flex-1 h-12 rounded-full bg-[#fffaf0] ring-2 ring-[#111] font-bold">{t("Not now")}</button>
        <button type="button" onClick={freeze} disabled={busy || left === 0}
          className="tap flex-[1.4] h-12 rounded-full bg-[#7cc8ff] ring-2 ring-[#111] shadow-[3px_3px_0_#111] font-display font-extrabold disabled:opacity-50">
          {left === 0 ? t("No freezes left") : `❄️ ${t("Use a freeze")}`}
        </button>
      </div>
    </div>
  );
}
