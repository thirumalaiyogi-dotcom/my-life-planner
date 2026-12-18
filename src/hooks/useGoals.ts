"use client";

import { withinFreeLimit } from "@/lib/pro";
import { useCallback, useEffect, useState } from "react";
import { useOnChange } from "@/lib/events";
import { createClient } from "@/lib/supabase/client";
import type { Goal, GoalPeriod } from "@/lib/types";
import { useToast } from "@/components/Toast";
import { t } from "@/lib/t";

export function useGoals() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  const load = useCallback(async () => {
    const { data, error } = await createClient().from("goals").select("id,title,period,progress,target,done,unit").order("created_at");
    if (error) setError(error.message);
    setGoals(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    load();
  }, [load]);

  useOnChange("goals", load);

  const add = useCallback(async (title: string, period: GoalPeriod, target?: number | null, unit?: string | null) => {
    if (!(await withinFreeLimit("goals"))) return;
    const { error } = await createClient().from("goals").insert({ title, period, target: target || null, unit: unit || null });
    if (error) setError(error.message);
    load();
  }, [load]);

  const setProgress = useCallback(async (id: string, progress: number) => {
    const p = Math.max(0, Math.min(100, Math.round(progress)));
    setGoals((prev) => prev.map((g) => (g.id === id ? { ...g, progress: p } : g)));
    const { error } = await createClient().from("goals").update({ progress: p }).eq("id", id);
    if (error) { setError(error.message); load(); }
  }, [load]);

  /** Counted goals: set how many are done; the % follows. */
  const setCount = useCallback(async (id: string, done: number) => {
    const g = goals.find((x) => x.id === id);
    if (!g?.target) return;
    const d = Math.max(0, Math.min(g.target, done));
    const progress = Math.round((d / g.target) * 100);
    setGoals((prev) => prev.map((x) => (x.id === id ? { ...x, done: d, progress } : x)));
    const { error } = await createClient().from("goals").update({ done: d, progress }).eq("id", id);
    if (error) { setError(error.message); load(); }
  }, [goals, load]);

  const edit = useCallback(async (id: string, patch: { title?: string; period?: GoalPeriod; target?: number | null; done?: number; unit?: string | null; progress?: number }) => {
    setGoals((prev) => prev.map((g) => (g.id === id ? { ...g, ...patch } : g)));
    const { error } = await createClient().from("goals").update(patch).eq("id", id);
    if (error) { setError(error.message); load(); }
  }, [load]);

  const remove = useCallback(async (id: string) => {
    const gone = goals.find((g) => g.id === id);
    setGoals((prev) => prev.filter((g) => g.id !== id));
    await createClient().from("goals").delete().eq("id", id);
    if (gone) toast(t("Goal deleted"), "success", { label: t("Undo"), run: async () => {
      await createClient().from("goals").insert(gone);
      load();
    } });
  }, [goals, load, toast]);

  return { goals, loading, error, add, setProgress, setCount, edit, remove, reload: load };
}
