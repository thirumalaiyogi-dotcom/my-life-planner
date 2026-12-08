"use client";

import { useState } from "react";
import { useGoals } from "@/hooks/useGoals";
import type { GoalPeriod } from "@/lib/types";
import { Card, EmptyState, LoadingRows, PageHeader, Segmented } from "@/components/ui";
import { useConfirm } from "@/components/Confirm";
import Icon from "@/components/Icon";
import Sheet, { Pills, field, labelCls } from "@/components/Sheet";
import type { Goal } from "@/lib/types";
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

function GoalSheet({ goal, onClose, onSave }: { goal: Goal; onClose: () => void; onSave: (p: { title: string; period: GoalPeriod }) => void }) {
  const [title, setTitle] = useState(goal.title);
  const [period, setPeriod] = useState<GoalPeriod>(goal.period);
  return (
    <Sheet open title={t("Edit goal")} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (title.trim()) { onSave({ title: title.trim(), period }); onClose(); } }} className="flex flex-col gap-4">
        <label className={labelCls}>{t("Goal")}
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} className={field} />
        </label>
        <div className={labelCls}>{t("Period")}
          <Pills value={period} onChange={setPeriod} label={t("Period")} options={PERIODS.map((p) => [p.key, t(p.label)])} />
        </div>
        <button className="tap h-12 rounded-2xl bg-brand text-white font-bold">{t("Save")}</button>
      </form>
    </Sheet>
  );
}

export default function GoalsPage() {
  const { goals, loading, error, add, setProgress, edit, remove } = useGoals();
  const [editing, setEditing] = useState<Goal | null>(null);
  const [period, setPeriod] = useState<GoalPeriod>("year");
  const [title, setTitle] = useState("");
  const confirm = useConfirm();
  const list = goals.filter((g) => g.period === period);
  const completed = list.filter((g) => g.progress >= 100).length;

  return (
    <>
      <PageHeader title={t("Goals")} back="/progress" />
      {editing && <GoalSheet goal={editing} onClose={() => setEditing(null)} onSave={(p) => edit(editing.id, p)} />}
      <div className="mb-4"><Segmented label={t("Goals")} value={period} onChange={setPeriod} options={PERIODS.map((p) => [p.key, t(p.label)] as [GoalPeriod, string])} /></div>

      <Card className="mb-4">
        <form onSubmit={(e) => { e.preventDefault(); if (title.trim()) { add(title.trim(), period); setTitle(""); } }} className="flex gap-2">
          <label className="sr-only" htmlFor="goal-title">{t("New goal")}</label>
          <input id="goal-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200}
            placeholder={t(`Add a ${PERIODS.find((p) => p.key === period)!.label.toLowerCase()} goal…`)}
            className="flex-1 min-w-0 h-12 rounded-xl border border-line bg-surface px-4 outline-none focus:border-brand" />
          <button disabled={!title.trim()} aria-label={t("Add")} className="tap size-12 rounded-xl bg-brand text-white grid place-items-center shrink-0 disabled:opacity-50"><Icon name="plus" /></button>
        </form>
      </Card>

      {error && <p role="alert" className="text-sm text-bad mb-3">{error}</p>}
      {list.length > 0 && <p className="text-sm text-muted mb-2">{t("{a} of {b} completed", { a: completed, b: list.length })}</p>}

      {loading ? <LoadingRows /> : list.length === 0 ? (
        <Card><EmptyState icon="target" title={t("No goals here yet.")} text={t("Write one goal above. Small and clear works best.")} /></Card>
      ) : (
        <div className="flex flex-col gap-3">
          {list.map((g) => (
            <Card key={g.id} className="flex flex-col gap-3">
              <div className="flex justify-between gap-3 items-start">
                <p className={`font-bold min-w-0 break-words ${g.progress >= 100 ? "text-good" : ""}`}>{g.title}</p>
                <span className={`text-sm font-bold shrink-0 px-2.5 py-1 rounded-full ${g.progress >= 100 ? "bg-good-soft text-good" : "bg-brand-soft text-brand"}`}>{g.progress >= 100 ? t("Done ✓") : `${g.progress}%`}</span>
              </div>
              <GoalSlider value={g.progress} label={g.title} onCommit={(v) => setProgress(g.id, v)} />
              <div className="flex flex-wrap items-center gap-2">
                {g.progress < 100 && <button onClick={() => setProgress(g.id, 100)} className="tap h-12 px-4 rounded-xl bg-good-soft text-good text-sm font-bold">{t("Mark done")}</button>}
                <button onClick={() => setEditing(g)} className="tap h-12 px-4 rounded-xl bg-segment text-sm font-bold">{t("Edit")}</button>
                <button onClick={async () => { if (await confirm({ title: t("Delete this goal?"), text: g.title })) remove(g.id); }} className="tap h-12 px-3 ml-auto rounded-xl text-sm text-bad font-semibold hover:bg-bad-soft">{t("Delete")}</button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
