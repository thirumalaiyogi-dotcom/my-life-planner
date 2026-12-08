"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { createClient } from "@/lib/supabase/client";
import { addDays, weekday, weekdayNames } from "@/lib/dates";
import { useDailyLog } from "@/hooks/useDailyLog";
import type { ImportantDate } from "@/lib/types";
import { t } from "@/lib/t";

export const WATER_GOAL = 8;
const HEALTH_EMPTY = { water_glasses: 0, sleep_hours: 0 };

/** Today's water and sleep (shared by the score and the cards). */
export function useTodayHealth(today: string) {
  const { row, change } = useDailyLog("health_logs", today, HEALTH_EMPTY);
  return { water: Number(row.water_glasses) || 0, sleep: Number(row.sleep_hours) || 0, setWater: (v: number) => change({ water_glasses: Math.max(0, Math.min(50, v)) }) };
}

/** This week Monday → Sunday; a green dot marks days where every planned habit was done. */
export function WeekStrip({ today, perfect }: { today: string; perfect: (iso: string) => boolean }) {
  const monday = addDays(today, -((weekday(today) + 6) % 7));
  const names = weekdayNames();
  return (
    <div className="grid grid-cols-7 gap-1.5 mb-4">
      {Array.from({ length: 7 }, (_, i) => {
        const d = addDays(monday, i);
        const isT = d === today;
        const good = d <= today && perfect(d);
        return (
          <Link key={d} href="/planner" aria-label={d}
            className={`tap rounded-2xl py-2 flex flex-col items-center gap-0.5 ${isT ? "bg-ink text-canvas shadow-card" : good ? "bg-good-soft" : "bg-surface shadow-card"}`}>
            <span className={`text-[11px] font-semibold ${isT ? "opacity-80" : "text-faint"}`}>{names[weekday(d)]}</span>
            <span className="text-base font-extrabold">{Number(d.slice(8))}</span>
            <span className={`size-1.5 rounded-full ${good ? "bg-good" : "bg-transparent"}`} />
          </Link>
        );
      })}
    </div>
  );
}

/** Round shortcut buttons: add a task, open the calendar, open reports. */
export function QuickActions({ onAdd }: { onAdd: () => void }) {
  const btn = "tap size-12 rounded-full bg-surface shadow-card grid place-items-center";
  return (
    <div className="flex gap-2 shrink-0">
      <button onClick={onAdd} aria-label={t("New task")} className={`${btn} text-brand`}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
      </button>
      <Link href="/planner" aria-label={t("Plan")} className={`${btn} text-good`}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="3" /><path d="M8 3v4M16 3v4M4 10h16M8 14h2M14 14h2M8 17h2" /></svg>
      </Link>
      <Link href="/reports" aria-label={t("Reports")} className={`${btn} text-[#e5527a]`}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 17l6-6 4 4 8-8M15 7h6v6" /></svg>
      </Link>
    </div>
  );
}

/** Water (tap + to add a glass), sleep and today's focus minutes. */
export function HealthCards({ water, sleep, setWater, focusMin, waterGoal = WATER_GOAL }: { water: number; sleep: number; setWater: (v: number) => void; focusMin: number; waterGoal?: number }) {
  const fill = Math.min(100, (water / waterGoal) * 100);
  const FOCUS_GOAL = 120;
  return (
    <div className="grid grid-cols-2 gap-3 mt-4">
      <div className="relative overflow-hidden rounded-3xl bg-surface shadow-card p-4 min-h-40 flex flex-col">
        <div className="water-fill absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#2b8bd6]/25 to-[#2b8bd6]/5 rounded-t-2xl" style={{ height: `${fill}%` }} aria-hidden="true" />
        <div className="relative flex flex-col h-full">
          <span className="size-9 rounded-full bg-surface shadow-card grid place-items-center" aria-hidden="true">💧</span>
          <p className="font-extrabold mt-2 leading-tight">{t("Water")}</p>
          <p className="mt-auto text-3xl font-extrabold tabular-nums">{water}<span className="text-base text-[#2b8bd6]">/{waterGoal}</span></p>
          <p className="text-[10px] font-bold tracking-widest text-[#2b8bd6] uppercase">{water >= waterGoal ? t("Hydrated") : t("glasses")}</p>
        </div>
        <button onClick={() => { try { navigator.vibrate?.(10); } catch {} setWater(water + 1); }} aria-label={t("Add a glass of water")}
          className="tap absolute right-3 bottom-3 size-12 rounded-full bg-surface shadow-card grid place-items-center text-[#2b8bd6] text-2xl font-bold">+</button>
      </div>
      <div className="flex flex-col gap-3">
        <Link href="/track" className="tap rounded-3xl bg-surface shadow-card p-4 flex-1 flex flex-col justify-between">
          <span className="text-xs font-bold text-muted uppercase tracking-wide">😴 {t("Sleep")}</span>
          <span className="text-2xl font-extrabold">{sleep ? `${sleep}h` : "—"}</span>
          <span className="text-[11px] text-muted">{sleep ? (sleep >= 7 ? t("Good") : t("A bit short")) : t("Tap to log")}</span>
        </Link>
        <div className="rounded-3xl bg-surface shadow-card p-4 flex-1 flex flex-col justify-between gap-1">
          <span className="text-xs font-bold text-muted uppercase tracking-wide">⏱ {t("Focus")}</span>
          <span className="text-2xl font-extrabold">{focusMin}m</span>
          <div className="h-1.5 rounded-full bg-good-soft overflow-hidden"><div className="h-full rounded-full bg-good transition-[width] duration-500" style={{ width: `${Math.min(100, (focusMin / FOCUS_GOAL) * 100)}%` }} /></div>
        </div>
      </div>
    </div>
  );
}

export const KIND_EMOJI: Record<ImportantDate["kind"], string> = { birthday: "🎂", anniversary: "💍", trip: "✈️", exam: "📝", event: "📅", other: "⭐" };

/** Next occurrence (this year or next for yearly dates) of an important date, as YYYY-MM-DD. */
export function nextOccurrence(d: ImportantDate, today: string): string {
  if (!d.yearly) return d.end_date && d.start_date < today && d.end_date >= today ? today : d.start_date;
  const y = Number(today.slice(0, 4));
  const md = d.start_date.slice(5);
  const thisYear = `${y}-${md}`;
  return thisYear >= today ? thisYear : `${y + 1}-${md}`;
}

/** "🎂 Amma's birthday · in 3 days" for anything in the next 14 days. */
export function UpcomingDates({ today }: { today: string }) {
  const [items, setItems] = useState<{ d: ImportantDate; on: string }[]>([]);
  useEffect(() => {
    createClient().from("important_dates").select("id,title,kind,start_date,end_date,yearly,remind").then(({ data }) => {
      const soon = addDays(today, 14);
      setItems(((data ?? []) as ImportantDate[]).map((d) => ({ d, on: nextOccurrence(d, today) }))
        .filter((x) => x.on >= today && x.on <= soon).sort((a, b) => a.on.localeCompare(b.on)).slice(0, 3));
    });
  }, [today]);
  if (!items.length) return null;
  const days = (on: string) => Math.round((new Date(on + "T00:00").getTime() - new Date(today + "T00:00").getTime()) / 86400000);
  return (
    <div className="flex gap-2 overflow-x-auto mt-3 -mx-1 px-1 pb-1">
      {items.map(({ d, on }) => {
        const n = days(on);
        return (
          <Link key={d.id} href="/planner?tab=dates" className="tap shrink-0 rounded-2xl bg-surface shadow-card px-3 py-2 flex items-center gap-2 max-w-[80%]">
            <span className="text-xl" aria-hidden="true">{KIND_EMOJI[d.kind]}</span>
            <span className="min-w-0">
              <span className="block text-sm font-bold truncate">{d.title}</span>
              <span className={`block text-xs font-semibold ${n === 0 ? "text-bad" : "text-muted"}`}>{n === 0 ? t("Today!") : n === 1 ? t("Tomorrow") : t("in {n} days", { n })}</span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}

const CONFETTI = ["#6558f5", "#a78bfa", "#16a878", "#f59e0b", "#db2777", "#2b8bd6"];

/** Confetti burst + message when everything for the day is done. */
export function Celebrate({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    try { navigator.vibrate?.([30, 60, 30, 60, 60]); } catch {}
    const id = setTimeout(onDone, 2800);
    return () => clearTimeout(id);
  }, [onDone]);
  const [pieces] = useState(() => Array.from({ length: 60 }, (_, i) => ({
    left: Math.random() * 100, delay: Math.random() * 0.6, dx: (Math.random() - 0.5) * 160, color: CONFETTI[i % CONFETTI.length], round: Math.random() > 0.6,
  })));
  return createPortal(
    <div className="fixed inset-0 z-[75] pointer-events-none overflow-hidden" aria-live="polite">
      {pieces.map((p, i) => (
        <span key={i} className="confetti-piece" style={{ left: `${p.left}%`, background: p.color, animationDelay: `${p.delay}s`, borderRadius: p.round ? 999 : 2, ["--dx" as string]: `${p.dx}px` }} />
      ))}
      <div className="absolute inset-x-0 top-1/3 flex justify-center">
        <div className="sheet-in rounded-3xl bg-surface shadow-card px-6 py-4 text-center">
          <p className="text-4xl" aria-hidden="true">🎉</p>
          <p className="text-xl font-extrabold">{t("Amazing! Everything done today.")}</p>
        </div>
      </div>
    </div>,
    document.body,
  );
}
