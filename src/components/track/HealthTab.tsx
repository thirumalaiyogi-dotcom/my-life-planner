"use client";

import { useDailyLog } from "@/hooks/useDailyLog";
import { Card } from "@/components/ui";
import { Counter, NumberField, SaveStatus, TextField } from "./fields";
import { t } from "@/lib/t";

const EMPTY = {
  water_glasses: 0, steps: 0, workout_min: 0, workout_type: "", sleep_hours: 0,
  meditation_min: 0, healthy_meals: 0, food_note: "",
};

export const WATER_GOAL = 8;

export default function HealthTab({ date }: { date: string }) {
  const { row, loading, status, change, persist } = useDailyLog("health_logs", date, EMPTY);
  if (loading) return <p className="text-muted">{t("Loading…")}</p>;
  const r = { ...row, workout_type: row.workout_type ?? "", food_note: row.food_note ?? "", sleep_hours: Number(row.sleep_hours) };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-end"><SaveStatus status={status} /></div>
      <Card>
        <Counter label="Water (glasses)" value={r.water_glasses} max={50} onChange={(v) => change({ water_glasses: v })} />
        <div className="h-2 rounded bg-water-soft mt-2" role="progressbar" aria-label={t("Water goal")} aria-valuenow={r.water_glasses} aria-valuemax={WATER_GOAL}>
          <div className="h-2 rounded bg-[#2b8bd6]" style={{ width: `${Math.min(100, (r.water_glasses / WATER_GOAL) * 100)}%` }} />
        </div>
        <p className="text-xs text-muted mt-1">{t("Goal: {n} glasses a day", { n: WATER_GOAL })}</p>
      </Card>
      <Card className="flex flex-col">
        <NumberField label="Walking" suffix="steps" step={100} max={200000} value={r.steps} onChange={(v) => change({ steps: v }, false)} onCommit={persist} />
        <NumberField label="Workout" suffix="min" max={1440} value={r.workout_min} onChange={(v) => change({ workout_min: v }, false)} onCommit={persist} />
        <TextField label="Workout type" placeholder="Yoga, gym, cycling…" value={r.workout_type} onChange={(v) => change({ workout_type: v }, false)} onCommit={persist} />
      </Card>
      <Card className="flex flex-col">
        <NumberField label="Sleep" suffix="hours" step={0.5} max={24} value={r.sleep_hours} onChange={(v) => change({ sleep_hours: v }, false)} onCommit={persist} />
        <NumberField label="Meditation" suffix="min" max={1440} value={r.meditation_min} onChange={(v) => change({ meditation_min: v }, false)} onCommit={persist} />
      </Card>
      <Card className="flex flex-col gap-2">
        <Counter label="Healthy meals" value={r.healthy_meals} max={10} onChange={(v) => change({ healthy_meals: v })} />
        <TextField label="What did you eat?" placeholder="e.g. idli, fruits, salad" value={r.food_note} onChange={(v) => change({ food_note: v }, false)} onCommit={persist} />
      </Card>
    </div>
  );
}
