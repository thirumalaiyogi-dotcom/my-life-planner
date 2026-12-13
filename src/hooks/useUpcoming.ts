"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Task } from "@/lib/types";
import { useToast } from "@/components/Toast";
import { t as tr } from "@/lib/t";
import { addDays, todayISO } from "@/lib/dates";
import { TASK_FIELDS, addNextRepeat, sortTasks } from "./useTasks";

/** How far back an unfinished one-time task still counts as overdue (same as before: 30 days). */
export const OVERDUE_DAYS = 30;

/**
 * Open tasks across days: overdue one-time tasks (last 30 days) and everything from today up to 60 days ahead.
 * Repeating tasks are never overdue: they roll forward by themselves.
 */
export function useUpcoming() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();
  const today = todayISO();

  const load = useCallback(async () => {
    const s = createClient();
    const [{ data: late }, { data: ahead }] = await Promise.all([
      s.from("tasks").select(TASK_FIELDS).eq("done", false).eq("repeat", "none")
        .lt("task_date", today).gte("task_date", addDays(today, -OVERDUE_DAYS)).order("task_date").limit(100),
      s.from("tasks").select(TASK_FIELDS).eq("done", false)
        .gte("task_date", today).lte("task_date", addDays(today, 60)).order("task_date").limit(300),
    ]);
    setTasks([...(late ?? []), ...(ahead ?? [])] as Task[]);
    setLoading(false);
  }, [today]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data load
    load();
  }, [load]);

  const update = useCallback(async (id: string, patch: Partial<Task>) => {
    const before = tasks.find((x) => x.id === id);
    if (!before) return;
    const s = createClient();
    if (patch.starred && !before.starred) {
      const { count } = await s.from("tasks").select("id", { count: "exact", head: true })
        .eq("task_date", patch.task_date ?? before.task_date).eq("starred", true).neq("id", id);
      if ((count ?? 0) >= 3) { toast(tr("Only 3 top tasks a day. Unstar one first."), "info"); return; }
    }
    if (patch.done === true) toast(tr("Task completed"));
    setTasks((prev) => prev.map((x) => (x.id === id ? { ...x, ...patch } : x)));
    const timing = "task_date" in patch || "start_time" in patch || "remind_before" in patch;
    const { error } = await s.from("tasks").update(timing ? { ...patch, reminded_at: null } : patch).eq("id", id);
    if (error) { toast(error.message, "info"); load(); return; }
    if (patch.done === true) { await addNextRepeat(before, patch.repeat); if ((patch.repeat ?? before.repeat ?? "none") !== "none") load(); }
  }, [load, tasks, toast]);

  const remove = useCallback(async (id: string) => {
    const gone = tasks.find((x) => x.id === id);
    setTasks((prev) => prev.filter((x) => x.id !== id));
    const { error } = await createClient().from("tasks").delete().eq("id", id);
    if (error) { load(); return; }
    if (gone) toast(tr("Task deleted"), "success", { label: tr("Undo"), run: async () => { await createClient().from("tasks").insert(gone); load(); } });
  }, [load, tasks, toast]);

  const moveAll = useCallback(async (ids: string[], to: string) => {
    setTasks((prev) => prev.map((x) => (ids.includes(x.id) ? { ...x, task_date: to } : x)));
    await createClient().from("tasks").update({ task_date: to, reminded_at: null }).in("id", ids);
    toast(tr("Moved to today"));
  }, [toast]);

  return { tasks: sortTasks(tasks), loading, update, remove, moveAll, reload: load, today };
}

/** Count of overdue one-time tasks, for the quiet one-line nudge. */
export function useOverdueCount(today: string, ver = 0) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let alive = true;
    createClient().from("tasks").select("id", { count: "exact", head: true }).eq("done", false).eq("repeat", "none")
      .lt("task_date", today).gte("task_date", addDays(today, -OVERDUE_DAYS))
      .then(({ count }) => { if (alive) setN(count ?? 0); });
    return () => { alive = false; };
  }, [today, ver]);
  return n;
}
