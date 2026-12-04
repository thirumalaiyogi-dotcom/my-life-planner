"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Goal, GoalPeriod } from "@/lib/types";

export function useGoals() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await createClient().from("goals").select("id,title,period,progress").order("created_at");
    if (error) setError(error.message);
    setGoals(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    load();
  }, [load]);

  const add = useCallback(async (title: string, period: GoalPeriod) => {
    const { error } = await createClient().from("goals").insert({ title, period });
    if (error) setError(error.message);
    load();
  }, [load]);

  const setProgress = useCallback(async (id: string, progress: number) => {
    const p = Math.max(0, Math.min(100, Math.round(progress)));
    setGoals((prev) => prev.map((g) => (g.id === id ? { ...g, progress: p } : g)));
    const { error } = await createClient().from("goals").update({ progress: p }).eq("id", id);
    if (error) { setError(error.message); load(); }
  }, [load]);

  const remove = useCallback(async (id: string) => {
    setGoals((prev) => prev.filter((g) => g.id !== id));
    await createClient().from("goals").delete().eq("id", id);
  }, []);

  return { goals, loading, error, add, setProgress, remove, reload: load };
}
