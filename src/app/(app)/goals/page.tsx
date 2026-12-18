"use client";

import { useState } from "react";
import { useGoals } from "@/hooks/useGoals";
import type { GoalPeriod } from "@/lib/types";
import { Card, EmptyState, LoadingRows, PageHeader, ProgressBar, Segmented } from "@/components/ui";
import { haptic } from "@/lib/haptic";
import CountSheet from "@/components/CountSheet";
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
      className="w-full h-8 accent-brand cursor-pointer" style={{ accentColor: v >= 100 ? "var(--good)" : "var(--mustard)" }} />
  );
}

/** "Read 24 books" → 24 and "books", so a counted goal is set up for you. */
function guessCount(title: string): { n: string; unit: string } {
  const m = title.match(/(\d[\d,]*)\s*([^\s\d.,!?]+)?/);
  if (!m) return { n: "", unit: "" };
  const n = m[1].replace(/,/g, "");
  return Number(n) > 1 ? { n, unit: (m[2] ?? "").slice(0, 30) } : { n: "", unit: "" };
}

const num = (v: number | null | undefined) => (v == null ? "" : String(Number(v)));

function GoalSheet({ goal, onClose, onSave }: { goal: Goal; onClose: () => void; onSave: (p: { title: string; period: GoalPeriod; target: number | null; done: number; unit: string | null; progress: number }) => void }) {
  const [title, setTitle] = useState(goal.title);
  const [period, setPeriod] = useState<GoalPeriod>(goal.period);
  const [target, setTarget] = useState(num(goal.target));
  const [done, setDone] = useState(num(goal.done ?? 0));
  const [unit, setUnit] = useState(goal.unit ?? "");
  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const tg = Number(target) > 0 ? Number(target) : null;
    const d = tg ? Math.min(tg, Math.max(0, Number(done) || 0)) : 0;
    onSave({ title: title.trim(), period, target: tg, done: d, unit: tg ? unit.trim() || null : null, progress: tg ? Math.round((d / tg) * 100) : goal.progress });
    onClose();
  }
  return (
    <Sheet open title={t("Edit goal")} onClose={onClose}>
      <form onSubmit={save} className="flex flex-col gap-4">
        <label className={labelCls}>{t("Goal")}
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} className={field} />
        </label>
        <div className={labelCls}>{t("Period")}
          <Pills value={period} onChange={setPeriod} label={t("Period")} options={PERIODS.map((p) => [p.key, t(p.label)])} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className={labelCls}>{t("Target number")}
            <input type="number" inputMode="numeric" min="0" value={target} onChange={(e) => setTarget(e.target.value)} placeholder={t("e.g. 24")} className={field} />
          </label>
          <label className={labelCls}>{t("Unit")}
            <input value={unit} onChange={(e) => setUnit(e.target.value)} maxLength={30} placeholder={t("e.g. books")} className={field} />
          </label>
        </div>
        {Number(target) > 0 && (
          <label className={labelCls}>{t("Done so far")}
            <input type="number" inputMode="numeric" min="0" value={done} onChange={(e) => setDone(e.target.value)} className={field} />
          </label>
        )}
        <p className="text-sm text-muted -mt-1">{t("Leave the target empty to track this goal in % with a slider.")}</p>
        <button className="tap h-12 rounded-2xl bg-brand font-bold">{t("Save")}</button>
      </form>
    </Sheet>
  );
}

/** Counted goal: big "8 / 24 books", a bar, and −1 / +1 buttons. */
function GoalCounter({ goal, onSet }: { goal: Goal; onSet: (n: number) => void }) {
  const done = Number(goal.done ?? 0), target = Number(goal.target);
  const finished = done >= target;
  const [sheet, setSheet] = useState(false);
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => setSheet(true)} aria-label={t("Enter count for {x}", { x: goal.title })} className="tap flex-1 min-w-0 text-left rounded-xl -ml-1 px-1 hover:bg-segment">
          <span className={`font-number text-[2rem] leading-none underline decoration-dotted decoration-2 underline-offset-[6px] ${finished ? "text-good" : ""}`}>{done}</span>
          <span className="font-number text-xl"> / {target}</span>{goal.unit && <span className="text-lg font-bold"> {goal.unit}</span>}
        </button>
        {sheet && <CountSheet title={goal.title} value={done} target={target} unit={goal.unit} onSave={onSet} onClose={() => setSheet(false)} />}
        <button onClick={() => { haptic(); onSet(done - 1); }} disabled={done <= 0} aria-label={t("One less: {x}", { x: goal.title })}
          className="tap h-12 w-14 shrink-0 rounded-2xl bg-field shadow-card text-ink font-number grid place-items-center disabled:opacity-40">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M5 12h14" /></svg>
        </button>
        <button onClick={() => { haptic(done + 1 >= target ? "success" : "tap"); onSet(done + 1); }} disabled={finished} aria-label={t("One more: {x}", { x: goal.title })}
          className="tap h-12 w-14 shrink-0 rounded-2xl bg-brand font-number flex items-center justify-center gap-0.5 disabled:opacity-40">
          <Icon name="plus" size={16} stroke={3} />1
        </button>
      </div>
      <ProgressBar value={goal.progress} label={goal.title} color={finished ? "bg-good" : "bg-[#b18cff]"} />
    </div>
  );
}

export default function GoalsPage() {
  const { goals, loading, error, add, setProgress, setCount, edit, remove } = useGoals();
  const [editing, setEditing] = useState<Goal | null>(null);
  const [period, setPeriod] = useState<GoalPeriod>("year");
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("");
  const [unit, setUnit] = useState("");
  const [touched, setTouched] = useState(false);
  const confirm = useConfirm();
  const list = goals.filter((g) => g.period === period);
  const completed = list.filter((g) => g.progress >= 100).length;

  return (
    <>
      <PageHeader title={t("Goals")} back="/progress" />
      {editing && <GoalSheet goal={editing} onClose={() => setEditing(null)} onSave={(p) => edit(editing.id, p)} />}
      <div className="mb-4"><Segmented label={t("Goals")} value={period} onChange={setPeriod} options={PERIODS.map((p) => [p.key, t(p.label)] as [GoalPeriod, string])} /></div>

      <Card className="mb-4">
        <form onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          add(title.trim(), period, Number(target) > 0 ? Number(target) : null, unit.trim() || null);
          setTitle(""); setTarget(""); setUnit(""); setTouched(false);
        }} className="flex flex-col gap-3">
          <label className="sr-only" htmlFor="goal-title">{t("New goal")}</label>
          <input id="goal-title" value={title} maxLength={200}
            onChange={(e) => { setTitle(e.target.value); if (!touched) { const g = guessCount(e.target.value); setTarget(g.n); setUnit(g.unit); } }}
            placeholder={t(`Add a ${PERIODS.find((p) => p.key === period)!.label.toLowerCase()} goal…`)}
            className={field} />
          {title.trim() && (
            <div className="flex flex-wrap items-end gap-2">
              <label className="flex flex-col gap-1 text-xs font-semibold text-muted w-28">{t("How many? (optional)")}
                <input type="number" inputMode="numeric" min="0" value={target} onChange={(e) => { setTarget(e.target.value); setTouched(true); }} placeholder="24"
                  className={`${field} text-base text-ink font-normal`} />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-muted flex-1 min-w-[7rem]">{t("Unit")}
                <input value={unit} onChange={(e) => { setUnit(e.target.value); setTouched(true); }} maxLength={30} placeholder={t("e.g. books")}
                  className={`${field} text-base text-ink font-normal`} />
              </label>
            </div>
          )}
          <button disabled={!title.trim()} className="tap h-12 rounded-full bg-brand font-display font-extrabold text-lg flex items-center justify-center gap-2 disabled:opacity-50"><Icon name="plus" size={22} stroke={3} />{t("Add goal")}</button>
          <p className="text-xs text-muted">{t("Tip: put a number in the goal, like “Read 24 books”, and you can count it up one by one.")}</p>
        </form>
      </Card>

      {error && <p role="alert" className="text-sm text-bad mb-3">{error}</p>}
      {list.length > 0 && <p className="text-sm font-bold text-muted mb-3 px-1">{t("{a} of {b} completed", { a: completed, b: list.length })}</p>}

      {loading ? <LoadingRows /> : list.length === 0 ? (
        <Card><EmptyState icon="target" title={t("No goals here yet.")} text={t("Write one goal above. Small and clear works best.")} /></Card>
      ) : (
        <div className="flex flex-col gap-3">
          {list.map((g) => {
            const fin = g.progress >= 100;
            return (
              <div key={g.id} className={`relative rounded-3xl p-4 shadow-card flex flex-col gap-3 ${fin ? "bg-good-soft" : "bg-surface"}`}>
                <div className="flex gap-3 items-start">
                  {fin && <span className="size-11 shrink-0 rounded-full bg-[#9be27a] ring-[2.5px] ring-[#111] text-[#111] grid place-items-center" aria-hidden="true"><Icon name="tick" size={22} stroke={3.4} /></span>}
                  <div className="fitbox min-w-0 flex-1"><p className="font-display font-extrabold text-[min(1.125rem,10cqi)] leading-snug">{g.title}</p></div>
                  {!fin && !g.target && <span className="shrink-0 font-number text-[1.7rem] leading-none">{g.progress}%</span>}
                </div>
                {g.target ? <GoalCounter goal={g} onSet={(n) => setCount(g.id, n)} />
                  : !fin && <GoalSlider value={g.progress} label={g.title} onCommit={(v) => setProgress(g.id, v)} />}
                <div className="flex flex-wrap items-center gap-2">
                  {fin && <span className="-rotate-6 px-2.5 py-1 rounded-lg bg-[#9be27a] ring-[2.5px] ring-[#111] text-[#111] font-number text-sm tracking-wide">{t("Done ✓")}</span>}
                  {!fin && <button onClick={() => (g.target ? setCount(g.id, Number(g.target)) : setProgress(g.id, 100))} className="tap h-11 px-4 rounded-full bg-[#9be27a] text-[#111] ring-2 ring-[#111] text-sm font-bold">{t("Mark done")}</button>}
                  <button onClick={() => setEditing(g)} className="tap h-11 px-4 rounded-full bg-field ring-2 ring-[color:var(--outline)] text-sm font-bold">{t("Edit")}</button>
                  <button onClick={async () => { if (await confirm({ title: t("Delete this goal?"), text: g.title })) remove(g.id); }} className="tap h-11 px-3 ml-auto rounded-full text-sm text-bad font-bold underline underline-offset-4 decoration-2">{t("Delete")}</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
