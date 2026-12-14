"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { addDays, currentStreakOn, longestStreakOn, todayISO } from "@/lib/dates";
import { inRow } from "@/lib/habitStats";
import type { Habit, HabitLog } from "@/lib/types";
import { useToast } from "@/components/Toast";
import { t } from "@/lib/t";

const HISTORY_DAYS = 400;

export function useHabits() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [logs, setLogs] = useState<HabitLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const today = todayISO();
  const toast = useToast();

  const load = useCallback(async () => {
    const supabase = createClient();
    const since = addDays(todayISO(), -HISTORY_DAYS);
    const [h, l] = await Promise.all([
      supabase.from("habits").select("id,name,target,unit,archived,days,sort,time_of_day,cue,color,emoji,created_at").eq("archived", false).order("sort").order("created_at"),
      supabase.from("habit_logs").select("habit_id,log_date,value,goal").gte("log_date", since),
    ]);
    if (h.error || l.error) setError((h.error ?? l.error)!.message);
    setHabits(h.data ?? []);
    setLogs(l.data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    load();
  }, [load]);

  const valueOn = useCallback(
    (habitId: string, date: string) => logs.find((l) => l.habit_id === habitId && l.log_date === date)?.value ?? 0,
    [logs],
  );

  const stats = useMemo(() => {
    const out: Record<string, { done: Set<string>; current: number; longest: number; inRow: number; start: string }> = {};
    for (const h of habits) {
      // A past day is done when it reached the target that applied that day, so editing the target keeps history.
      // Today always uses the current target.
      const done = new Set(logs.filter((l) => l.habit_id === h.id && l.value >= (l.log_date === today ? h.target : l.goal ?? h.target)).map((l) => l.log_date));
      // Tracking starts the day the habit was made (or its earliest check-in, if filled in for earlier days).
      const first = [...done].sort()[0];
      const made = h.created_at ? h.created_at.slice(0, 10) : first ?? today;
      const start = first && first < made ? first : made;
      out[h.id] = { done, current: currentStreakOn(done, today, h.days), longest: longestStreakOn(done, h.days), inRow: inRow(done, today, h.days, start), start };
    }
    return out;
  }, [habits, logs, today]);

  /** Set a habit's value for a date (0 removes the check-in). */
  const setValue = useCallback(async (habitId: string, date: string, value: number) => {
    const v = Math.max(0, value);
    const habit = habits.find((h) => h.id === habitId);
    if (habit && date === todayISO() && v >= habit.target) {
      const before = logs.find((l) => l.habit_id === habitId && l.log_date === date)?.value ?? 0;
      if (before < habit.target) {
        const done = new Set(logs.filter((l) => l.habit_id === habitId && l.value >= (l.log_date === date ? habit.target : l.goal ?? habit.target)).map((l) => l.log_date));
        done.add(date);
        const streak = currentStreakOn(done, date, habit.days);
        toast(streak > 1 ? t("{x} done · {n}-day streak!", { x: habit.name, n: streak }) : t("{x} done. Great start!", { x: habit.name }));
      }
    }
    setLogs((prev) => {
      const rest = prev.filter((l) => !(l.habit_id === habitId && l.log_date === date));
      return v > 0 ? [...rest, { habit_id: habitId, log_date: date, value: v, goal: habit?.target ?? null }] : rest;
    });
    const supabase = createClient();
    const res = v > 0
      ? await supabase.from("habit_logs").upsert({ habit_id: habitId, log_date: date, value: v, ...(habit ? { goal: habit.target } : {}) }, { onConflict: "habit_id,log_date" })
      : await supabase.from("habit_logs").delete().eq("habit_id", habitId).eq("log_date", date);
    if (res.error) {
      setError(res.error.message);
      load();
    }
  }, [load, habits, logs, toast]);

  return { habits, logs, loading, error, today, valueOn, stats, setValue, reload: load };
}
