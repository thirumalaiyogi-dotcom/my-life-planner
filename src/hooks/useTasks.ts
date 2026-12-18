"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Priority, Repeat, Task, TaskCategory } from "@/lib/types";
import { useToast } from "@/components/Toast";
import { t as tr } from "@/lib/t";
import { addDays, toISODate, todayISO } from "@/lib/dates";
import { useOnChange } from "@/lib/events";

const RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
export const TASK_FIELDS = "id,title,priority,task_date,start_time,done,repeat,remind_before,duration_min,starred,focus_min,category,subtasks";

export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) =>
    Number(a.done) - Number(b.done) ||
    Number(!!b.starred) - Number(!!a.starred) ||
    (a.start_time ?? "99").localeCompare(b.start_time ?? "99") ||
    RANK[a.priority] - RANK[b.priority]);
}

/** The next date a repeating task falls on. */
export function nextRepeatDate(iso: string, repeat: Repeat): string | null {
  if (repeat === "daily") return addDays(iso, 1);
  if (repeat === "weekly") return addDays(iso, 7);
  if (repeat === "monthly") {
    const [y, m, d] = iso.split("-").map(Number);
    const last = new Date(y, m + 1, 0).getDate();
    return toISODate(new Date(y, m, Math.min(d, last)));
  }
  return null;
}

/**
 * Keeps repeating tasks to one copy a day:
 * - a repeating task left unfinished on an earlier day moves to its next day on or after today
 *   (unless that day already has it), so it never needs "carry over";
 * - if a day ended up with two copies of the same repeating task, the extra copy is removed
 *   (the finished one is kept, else the oldest).
 * Returns true when something changed.
 */
async function tidyRepeating(today: string) {
  const s = createClient();
  let changed = false;
  const { data: old } = await s.from("tasks").select("id,title,task_date,repeat")
    .lt("task_date", today).gte("task_date", addDays(today, -60)).eq("done", false).neq("repeat", "none")
    .order("task_date", { ascending: false });
  const seen = new Set<string>();
  for (const x of old ?? []) {
    if (seen.has(x.title)) continue; // only the latest unfinished copy of each series rolls forward
    seen.add(x.title);
    let d = x.task_date as string;
    for (let i = 0; i < 400 && d < today; i++) d = nextRepeatDate(d, x.repeat as Repeat) ?? today;
    const { count } = await s.from("tasks").select("id", { count: "exact", head: true }).eq("task_date", d).eq("title", x.title);
    if (!count) { await s.from("tasks").update({ task_date: d, reminded_at: null }).eq("id", x.id); changed = true; }
  }
  const { data: todays } = await s.from("tasks").select("id,title,done,repeat").eq("task_date", today).neq("repeat", "none").order("created_at");
  const groups = new Map<string, { id: string; done: boolean }[]>();
  for (const x of todays ?? []) groups.set(x.title, [...(groups.get(x.title) ?? []), x]);
  const extra: string[] = [];
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const keep = list.find((x) => x.done) ?? list[0];
    extra.push(...list.filter((x) => x.id !== keep.id && !x.done).map((x) => x.id));
  }
  if (extra.length) { await s.from("tasks").delete().in("id", extra); changed = true; }
  return changed;
}

/** Completing a repeating task puts the next one on the calendar (once). */
export async function addNextRepeat(before: Task, repeat?: Repeat) {
  const rep = (repeat ?? before.repeat ?? "none") as Repeat;
  if (rep === "none") return;
  const nd = nextRepeatDate(before.task_date, rep);
  if (!nd) return;
  const supabase = createClient();
  const { count } = await supabase.from("tasks").select("id", { count: "exact", head: true }).eq("task_date", nd).eq("title", before.title);
  if (!count) await supabase.from("tasks").insert({ title: before.title, priority: before.priority, start_time: before.start_time, repeat: rep, remind_before: before.remind_before ?? null, duration_min: before.duration_min ?? null, category: before.category ?? null, subtasks: (before.subtasks ?? []).map((x) => ({ ...x, d: false })), task_date: nd });
}

export type NewTask = { title: string; priority: Priority; start_time: string | null; repeat?: Repeat; remind_before?: number | null; duration_min?: number | null; category?: TaskCategory | null; task_date?: string };

export function useTasks(date: string) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  const load = useCallback(async () => {
    if (date === todayISO()) { try { await tidyRepeating(date); } catch { /* best effort */ } }
    const { data, error } = await createClient()
      .from("tasks").select(TASK_FIELDS).eq("task_date", date).order("created_at");
    if (error) setError(error.message);
    setTasks((data ?? []) as Task[]);
    setLoading(false);
  }, [date]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data load on date change
    load();
  }, [load]);
  useOnChange("tasks", load);

  const update = useCallback(async (id: string, patch: Partial<Task>) => {
    const before = tasks.find((x) => x.id === id);
    if (patch.starred && !before?.starred && tasks.filter((x) => x.starred && x.id !== id).length >= 3) {
      toast(tr("Only 3 top tasks a day. Unstar one first."), "info");
      return;
    }
    const next = tasks.map((x) => (x.id === id ? { ...x, ...patch } : x)).filter((x) => x.task_date === date);
    if (patch.done === true && next.length > 1 && next.every((x) => x.done)) toast(tr("All tasks done for the day. Well done!"));
    else if (patch.done === true) toast(tr("Task completed"));
    setTasks(next);
    const timing = "task_date" in patch || "start_time" in patch || "remind_before" in patch;
    const supabase = createClient();
    const { error } = await supabase.from("tasks").update(timing ? { ...patch, reminded_at: null } : patch).eq("id", id);
    if (error) { setError(error.message); load(); return; }
    if (patch.done === true && before) await addNextRepeat(before, patch.repeat);
  }, [date, load, tasks, toast]);

  const add = useCallback(async (x: NewTask) => {
    const { error } = await createClient().from("tasks").insert({ task_date: date, ...x });
    if (error) setError(error.message);
    load();
  }, [date, load]);

  const remove = useCallback(async (id: string) => {
    const gone = tasks.find((x) => x.id === id);
    setTasks((prev) => prev.filter((x) => x.id !== id));
    const { error } = await createClient().from("tasks").delete().eq("id", id);
    if (error) { setError(error.message); load(); return; }
    if (gone) toast(tr("Task deleted"), "success", { label: tr("Undo"), run: async () => {
      await createClient().from("tasks").insert(gone);
      load();
    } });
  }, [load, tasks, toast]);

  return { tasks: sortTasks(tasks), loading, error, update, add, remove, reload: load };
}
