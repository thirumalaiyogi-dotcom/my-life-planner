"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type Table = "health_logs" | "growth_logs";
export type Metric = {
  key: string; table: Table; field: string; emoji: string; label: string; unit: string;
  goal: number; max: number; step: number; quick: number[]; choices?: number[];
  note?: { field: string; label: string; placeholder: string }; color: string;
};

/** Everything the rings, sheets and chart need for each tracked number. */
export const METRICS: Metric[] = [
  { key: "water", table: "health_logs", field: "water_glasses", emoji: "💧", label: "Water", unit: "glasses", goal: 8, max: 50, step: 1, quick: [1, 2], color: "#2b8bd6" },
  { key: "steps", table: "health_logs", field: "steps", emoji: "🚶", label: "Walking", unit: "steps", goal: 8000, max: 200000, step: 500, quick: [500, 1000, 2000], color: "#16a878" },
  { key: "sleep", table: "health_logs", field: "sleep_hours", emoji: "😴", label: "Sleep", unit: "hours", goal: 7, max: 24, step: 0.5, quick: [], choices: [5, 6, 6.5, 7, 7.5, 8, 9], color: "#6558f5" },
  { key: "workout", table: "health_logs", field: "workout_min", emoji: "🏋️", label: "Workout", unit: "min", goal: 30, max: 1440, step: 5, quick: [10, 15, 30],
    note: { field: "workout_type", label: "Workout type", placeholder: "Yoga, gym, cycling…" }, color: "#ea580c" },
  { key: "meditation", table: "health_logs", field: "meditation_min", emoji: "🧘", label: "Meditation", unit: "min", goal: 10, max: 1440, step: 5, quick: [5, 10, 20], color: "#0e9f9a" },
  { key: "meals", table: "health_logs", field: "healthy_meals", emoji: "🥗", label: "Healthy meals", unit: "meals", goal: 3, max: 10, step: 1, quick: [1],
    note: { field: "food_note", label: "What did you eat?", placeholder: "e.g. idli, fruits, salad" }, color: "#65a30d" },
  { key: "reading", table: "growth_logs", field: "reading_pages", emoji: "📖", label: "Reading", unit: "pages", goal: 20, max: 5000, step: 1, quick: [5, 10, 20],
    note: { field: "book_title", label: "Book", placeholder: "Book title" }, color: "#db2777" },
  { key: "learning", table: "growth_logs", field: "learning_min", emoji: "🎓", label: "Learning", unit: "min", goal: 30, max: 1440, step: 5, quick: [10, 15, 30],
    note: { field: "learning_topic", label: "Topic", placeholder: "What did you learn?" }, color: "#7c3aed" },
  { key: "skill", table: "growth_logs", field: "skill_min", emoji: "🎸", label: "Skill practice", unit: "min", goal: 20, max: 1440, step: 5, quick: [10, 15, 30],
    note: { field: "skill_name", label: "Skill", placeholder: "Guitar, coding, speaking…" }, color: "#d97706" },
];

/** The person's own daily goals (profiles.tracker_goals), falling back to the defaults above. */
export function useTrackerGoals() {
  const [custom, setCustom] = useState<Record<string, number>>({});
  const [uid, setUid] = useState<string | null>(null);
  useEffect(() => {
    const s = createClient();
    s.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      setUid(data.user.id);
      const { data: p } = await s.from("profiles").select("tracker_goals").eq("id", data.user.id).maybeSingle();
      if (p?.tracker_goals && typeof p.tracker_goals === "object") setCustom(p.tracker_goals as Record<string, number>);
    });
  }, []);
  const goal = useCallback((m: Metric) => (custom[m.key] > 0 ? custom[m.key] : m.goal), [custom]);
  const setGoal = useCallback(async (key: string, v: number) => {
    const next = { ...custom, [key]: v };
    setCustom(next);
    if (uid) await createClient().from("profiles").update({ tracker_goals: next }).eq("id", uid);
  }, [custom, uid]);
  return { goal, setGoal };
}
