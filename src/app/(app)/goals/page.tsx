"use client";

import { useState } from "react";
import { useGoals } from "@/hooks/useGoals";
import type { GoalPeriod } from "@/lib/types";
import { Card, PageHeader } from "@/components/ui";
import { t } from "@/lib/t";

const PERIODS: { key: GoalPeriod; label: string }[] = [
  { key: "year", label: "Yearly" },
  { key: "month", label: "Monthly" },
  { key: "week", label: "Weekly" },
  { key: "day", label: "Daily" },
];

/** Drag to set progress; saves when the finger is lifted. */
function GoalSlider({ value, label, onCommit }: { value: number; label: string; onCommit: (v: number) => void }) {
  const [v, setV] = useState(value);
  const [prev, setPrev] = useState(value);
  if (value !== prev) { setPrev(value); setV(value); }
  const commit = () => { if (v !== value) onCommit(v); };
  return (
    <input type="range" min={0} max={100} step={5} value={v} aria-label={label}
      onChange={(e) => setV(Number(e.target.value))} onPointerUp={commit} onKeyUp={commit} onBlur={commit}
      className="w-full h-8 accent-brand cursor-pointer" style={{ accentColor: v >= 100 ? "var(--good)" : "var(--brand)" }} />
  );
}

export default function GoalsPage() {
  const { goals, loading, error, add, setProgress, remove } = useGoals();
  const [period, setPeriod] = useState<GoalPeriod>("year");
  const [title, setTitle] = useState("");
  const list = goals.filter((g) => g.period === period);
  const completed = list.filter((g) => g.progress >= 100).length;

  return (
    <>
      <PageHeader title={t("Goals")} />
      <div role="tablist" className="grid grid-cols-4 bg-segment rounded-2xl p-1 mb-4">
        {PERIODS.map((p) => (
          <button key={p.key} role="tab" aria-selected={period === p.key} onClick={() => setPeriod(p.key)}
            className={`h-10 rounded-xl text-sm ${period === p.key ? "bg-surface font-bold" : "text-muted font-semibold"}`}>
            {t(p.label)}
          </button>
        ))}
      </div>

      <Card className="mb-4">
        <form onSubmit={(e) => { e.preventDefault(); if (title.trim()) { add(title.trim(), period); setTitle(""); } }} className="flex gap-2">
          <label className="sr-only" htmlFor="goal-title">{t("New goal")}</label>
          <input id="goal-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200}
            placeholder={t(`Add a ${PERIODS.find((p) => p.key === period)!.label.toLowerCase()} goal…`)}
            className="flex-1 h-12 rounded-xl border border-line px-4" />
          <button className="h-12 px-5 rounded-xl bg-brand text-white font-bold">{t("Add")}</button>
        </form>
      </Card>

      {error && <p role="alert" className="text-sm text-bad mb-3">{error}</p>}
      {list.length > 0 && <p className="text-sm text-muted mb-2">{t("{a} of {b} completed", { a: completed, b: list.length })}</p>}

      {loading ? <p className="text-muted">{t("Loading…")}</p> : list.length === 0 ? (
        <Card><p className="text-muted">{t("No goals here yet.")}</p></Card>
      ) : (
        <div className="flex flex-col gap-3">
          {list.map((g) => (
            <Card key={g.id} className="flex flex-col gap-3">
              <div className="flex justify-between gap-3 items-start">
                <p className={`font-bold ${g.progress >= 100 ? "text-good" : ""}`}>{g.title}</p>
                <span className="text-sm font-bold shrink-0">{g.progress >= 100 ? t("Done ✓") : `${g.progress}%`}</span>
              </div>
              <GoalSlider value={g.progress} label={g.title} onCommit={(v) => setProgress(g.id, v)} />
              <div className="flex items-center gap-2">
                {g.progress < 100 && <button onClick={() => setProgress(g.id, 100)} className="h-11 px-4 rounded-xl bg-brand-soft text-brand text-sm font-bold">{t("Mark done")}</button>}
                <button onClick={() => remove(g.id)} className="h-11 px-3 ml-auto text-sm text-bad font-semibold">{t("Delete")}</button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
