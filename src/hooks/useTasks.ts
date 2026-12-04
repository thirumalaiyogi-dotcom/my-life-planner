"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Priority, Task } from "@/lib/types";
import { useToast } from "@/components/Toast";
import { t as tr } from "@/lib/t";

const RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) =>
    Number(a.done) - Number(b.done) ||
    (a.start_time ?? "99").localeCompare(b.start_time ?? "99") ||
    RANK[a.priority] - RANK[b.priority]);
}

export function useTasks(date: string) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  const load = useCallback(async () => {
    const { data, error } = await createClient()
      .from("tasks").select("id,title,priority,task_date,start_time,done").eq("task_date", date).order("created_at");
    if (error) setError(error.message);
    setTasks(data ?? []);
    setLoading(false);
  }, [date]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data load on date change
    load();
  }, [load]);

  const update = useCallback(async (id: string, patch: Partial<Task>) => {
    const next = tasks.map((t) => (t.id === id ? { ...t, ...patch } : t));
    if (patch.done === true && next.length > 1 && next.every((t) => t.done)) toast(tr("All tasks done for the day. Well done!"));
    else if (patch.done === true) toast(tr("Task completed"));
    setTasks(next);
    const { error } = await createClient().from("tasks").update(patch).eq("id", id);
    if (error) { setError(error.message); load(); }
  }, [load, tasks, toast]);

  const add = useCallback(async (t: { title: string; priority: Priority; start_time: string | null }) => {
    const { error } = await createClient().from("tasks").insert({ ...t, task_date: date });
    if (error) setError(error.message);
    load();
  }, [date, load]);

  const remove = useCallback(async (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    const { error } = await createClient().from("tasks").delete().eq("id", id);
    if (error) { setError(error.message); load(); }
  }, [load]);

  return { tasks: sortTasks(tasks), loading, error, update, add, remove };
}
