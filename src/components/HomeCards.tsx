"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Art } from "@/components/art/Art";
import { createPortal } from "react-dom";
import { createClient } from "@/lib/supabase/client";
import { addDays, weekday, weekdayNames } from "@/lib/dates";
import { useDailyLog } from "@/hooks/useDailyLog";
import type { ImportantDate } from "@/lib/types";
import { t } from "@/lib/t";
import Icon from "./Icon";
import { haptic } from "@/lib/haptic";

export const WATER_GOAL = 8;
const HEALTH_EMPTY = { water_glasses: 0, sleep_hours: 0 };

/** Today's water and sleep (shared by the score and the cards). */
export function useTodayHealth(today: string) {
  const { row, change } = useDailyLog("health_logs", today, HEALTH_EMPTY);
  return { water: Number(row.water_glasses) || 0, sleep: Number(row.sleep_hours) || 0, setWater: (v: number) => change({ water_glasses: Math.max(0, Math.min(50, v)) }) };
}

/** This week Monday → Sunday in one card; today is a red circle, a green dot marks days where every planned habit was done. */
export function WeekStrip({ today, perfect }: { today: string; perfect: (iso: string) => boolean }) {
  const monday = addDays(today, -((weekday(today) + 6) % 7));
  const names = weekdayNames();
  return (
    <nav aria-label={t("This week")} className="grid grid-cols-7 gap-0.5 rounded-2xl bg-surface shadow-card px-1 py-1.5 mb-3">
      {Array.from({ length: 7 }, (_, i) => {
        const d = addDays(monday, i);
        const isT = d === today;
        const good = d <= today && perfect(d);
        return (
          <Link key={d} href="/planner" aria-label={d} aria-current={isT ? "date" : undefined}
            className="tap rounded-2xl py-0.5 flex flex-col items-center gap-0.5 min-h-12">
            <span className="text-[11px] font-bold">{names[weekday(d)]}</span>
            <span className={`size-8 grid place-items-center rounded-full text-[14px] font-bold tabular-nums ${isT ? "bg-[#ff5a4e] text-white ring-2 ring-[#111]" : ""}`}>{Number(d.slice(8))}</span>
            <span className={`size-2 rounded-full ${good ? "bg-good ring-1 ring-[#111]" : d < today ? "ring-1 ring-[var(--muted)]" : "bg-transparent"}`} />
          </Link>
        );
      })}
    </nav>
  );
}

/** Round shortcut buttons: add a task, open the calendar, open reports. */
export function QuickActions({ onAdd }: { onAdd: () => void }) {
  const btn = "tap size-12 rounded-full bg-surface shadow-card grid place-items-center";
  return (
    <div className="flex gap-2 shrink-0">
      <button onClick={onAdd} aria-label={t("New task")} className={`${btn} text-brand`}>
        <Icon name="plus" size={22} stroke={2.6} />
      </button>
      <Link href="/planner" aria-label={t("Plan")} className={`${btn} text-good`}>
        <Icon name="calendar" size={20} stroke={2.2} />
      </Link>
      <Link href="/reports" aria-label={t("Reports")} className={`${btn} text-rose`}>
        <Icon name="trend" size={20} stroke={2.4} />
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
        <div className="water-fill absolute inset-x-0 bottom-0 bg-gradient-to-t from-water/25 to-water/5 rounded-t-2xl" style={{ height: `${fill}%` }} aria-hidden="true" />
        <div className="relative flex flex-col h-full">
          <span className="size-9 rounded-full bg-water-soft text-water grid place-items-center" aria-hidden="true"><Icon name="droplet" size={18} fill stroke={1.5} /></span>
          <p className="font-extrabold mt-2 leading-tight">{t("Water")}</p>
          <p className="mt-auto text-3xl font-extrabold tabular-nums">{water}<span className="text-base text-water">/{waterGoal}</span></p>
          <p className="text-[11px] font-bold tracking-widest text-water uppercase">{water >= waterGoal ? t("Hydrated") : t("glasses")}</p>
        </div>
        <button onClick={() => { haptic(water + 1 === waterGoal ? "success" : "tap"); setWater(water + 1); }} aria-label={t("Add a glass of water")}
          className="tap absolute right-3 bottom-3 size-12 rounded-full bg-surface shadow-card grid place-items-center text-water"><Icon name="plus" size={24} stroke={2.6} /></button>
      </div>
      <div className="flex flex-col gap-3">
        <Link href="/track" className="tap lift rounded-3xl bg-surface shadow-card p-4 flex-1 flex flex-col justify-between">
          <span className="text-xs font-bold text-muted uppercase tracking-wide flex items-center gap-1.5"><Icon name="moon" size={14} stroke={2.4} className="text-accent" />{t("Sleep")}</span>
          <span className="text-2xl font-extrabold">{sleep ? `${sleep}h` : "—"}</span>
          <span className="text-[11px] text-muted">{sleep ? (sleep >= 7 ? t("Good") : t("A bit short")) : t("Tap to log")}</span>
        </Link>
        <div className="rounded-3xl bg-surface shadow-card p-4 flex-1 flex flex-col justify-between gap-1">
          <span className="text-xs font-bold text-muted uppercase tracking-wide flex items-center gap-1.5"><Icon name="target" size={14} stroke={2.4} className="text-good" />{t("Focus")}</span>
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

const CONFETTI = ["#111111", "#ff5a4e", "#2f9e44", "#ffc93c", "#8fd3ff", "#c9b8ff"];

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
        <div className="dialog-in rounded-3xl bg-surface shadow-card px-6 pb-4 pt-2 text-center flex flex-col items-center">
          <Art name="priya-cheer" width={140} className="h-auto w-32 -mt-16" />
          <p className="text-xl font-extrabold">{t("Amazing! Everything done today.")}</p>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** The single next important date (birthday, exam, trip…) in the coming 60 days. */
export function NextEvent({ today }: { today: string }) {
  const [next, setNext] = useState<{ d: ImportantDate; on: string } | null | undefined>(undefined);
  useEffect(() => {
    createClient().from("important_dates").select("id,title,kind,start_date,end_date,yearly,remind").then(({ data }) => {
      const until = addDays(today, 60);
      const list = ((data ?? []) as ImportantDate[]).map((d) => ({ d, on: nextOccurrence(d, today) }))
        .filter((x) => x.on >= today && x.on <= until).sort((a, b) => a.on.localeCompare(b.on));
      setNext(list[0] ?? null);
    });
  }, [today]);
  if (next === undefined) return <div className="skel h-[72px] !rounded-3xl" />;
  if (!next) {
    return (
      <Link href="/planner?tab=dates" className="tap rounded-3xl bg-surface shadow-card p-4 min-h-[72px] flex items-center gap-3">
        <span className="size-11 shrink-0 rounded-2xl bg-segment text-muted grid place-items-center"><Icon name="calendar" size={20} /></span>
        <span className="flex-1 min-w-0">
          <span className="block font-semibold">{t("No events coming up")}</span>
          <span className="block text-sm text-muted">{t("Add birthdays, exams and trips")}</span>
        </span>
        <Icon name="chevron" size={20} className="text-faint" />
      </Link>
    );
  }
  const n = Math.round((new Date(next.on + "T00:00").getTime() - new Date(today + "T00:00").getTime()) / 86400000);
  return (
    <Link href="/planner?tab=dates" className="tap rounded-3xl bg-surface shadow-card p-3 flex flex-col gap-2">
      <span className="flex items-center gap-2 min-w-0">
        <span className="text-xl" aria-hidden="true">{KIND_EMOJI[next.d.kind]}</span>
        <span className="flex-1 min-w-0">
          <span className="block text-xs font-bold text-muted uppercase tracking-wide">{t("Coming up")}</span>
          <span className="block font-bold font-display text-base leading-tight break-words">{next.d.title}</span>
        </span>
        <Icon name="chevron" size={20} className="shrink-0" />
      </span>
      {n === 0 ? <span className="text-lg font-bold text-bad">{t("Today!")}</span> : <Countdown to={next.on} />}
    </Link>
  );
}


/** Big boxed countdown "1 : 15 : 32" (days : hours : minutes) to the start of a date. Updates every minute. */
export function Countdown({ to }: { to: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(id); }, []);
  const left = Math.max(0, new Date(to + "T00:00").getTime() - now);
  const parts: [number, string][] = [[Math.floor(left / 86400000), t("Days")], [Math.floor(left / 3600000) % 24, t("Hours")], [Math.floor(left / 60000) % 60, t("Min")]];
  return (
    <span className="flex items-start justify-center gap-1.5" role="timer" aria-label={parts.map(([v, l]) => `${v} ${l}`).join(", ")}>
      {parts.map(([v, l], i) => (
        <span key={l} className="contents">
          {i > 0 && <span className="font-number text-xl pt-2.5" aria-hidden="true">:</span>}
          <span className="flex flex-col items-center gap-1">
            <span className="font-number text-[1.6rem] leading-none min-w-[3.6rem] h-12 grid place-items-center rounded-xl bg-[var(--field)] shadow-card tabular-nums">{String(v).padStart(2, "0")}</span>
            <span className="text-[11px] font-semibold">{l}</span>
          </span>
        </span>
      ))}
    </span>
  );
}
