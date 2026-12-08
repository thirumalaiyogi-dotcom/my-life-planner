"use client";

import { useCallback, useEffect, useState } from "react";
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

  const edit = useCallback(async (id: string, patch: { title?: string; period?: GoalPeriod }) => {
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

  return { goals, loading, error, add, setProgress, edit, remove, reload: load };
}
