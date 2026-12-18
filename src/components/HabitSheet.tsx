"use client";

import { useState } from "react";
import type { Habit, HabitColor, TimeOfDay } from "@/lib/types";
import { HABIT_COLORS, HABIT_EMOJIS, habitLook } from "@/lib/habitLook";
import Sheet, { Pills, field, labelCls } from "./Sheet";
import { weekdayNames } from "@/lib/dates";
import { t } from "@/lib/t";
import { useAppMode } from "@/lib/mode";

export type HabitDraft = { name: string; target: number; unit: string | null; days: number[] | null; time_of_day: TimeOfDay; cue: string | null; color: HabitColor; emoji: string };
export const TIMES: [TimeOfDay, string][] = [["any", "Any time"], ["morning", "Morning"], ["afternoon", "Afternoon"], ["evening", "Evening"]];

/** Create or edit a habit: name, daily target, unit and which weekdays. */
export default function HabitSheet({ habit, onClose, onSave, onRemove, onMove, header }: {
  habit?: Habit;
  header?: React.ReactNode;
  onClose: () => void;
  onSave: (d: HabitDraft) => void;
  onRemove?: () => void;
  onMove?: (dir: -1 | 1) => void;
}) {
  const [name, setName] = useState(habit?.name ?? "");
  // Kept as text so the box can be emptied while typing (e.g. delete "1", type "25").
  const [target, setTarget] = useState(String(habit?.target ?? 1));
  const [targetTouched, setTargetTouched] = useState(!!habit);
  const [unit, setUnit] = useState(habit?.unit ?? "");
  const [days, setDays] = useState<number[]>(habit?.days?.length ? habit.days : [0, 1, 2, 3, 4, 5, 6]);
  const [time, setTime] = useState<TimeOfDay>(habit?.time_of_day ?? "any");
  const [cue, setCue] = useState(habit?.cue ?? "");
  const look = habitLook({ color: habit?.color, emoji: habit?.emoji, name: habit?.name ?? "" });
  const [color, setColor] = useState<HabitColor>(habit?.color ?? "violet");
  const [emoji, setEmoji] = useState(habit ? look.emoji : "✨");
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [more, setMore] = useState(useAppMode() === "full");
  const names = weekdayNames();
  const order = [1, 2, 3, 4, 5, 6, 0]; // Monday first

  function toggle(d: number) {
    setDays((p) => (p.includes(d) ? (p.length > 1 ? p.filter((x) => x !== d) : p) : [...p, d].sort()));
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) { setErr(t("Please type a habit name.")); return; }
    onSave({ name: name.trim(), target: Math.max(1, Math.round(Number(target)) || 1), unit: unit.trim() || null, days: days.length === 7 ? null : days, time_of_day: time, cue: cue.trim() || null, color, emoji });
    onClose();
  }

  return (
    <Sheet open title={habit ? t("Edit habit") : header ? t("Add") : t("New habit")} onClose={onClose}>
      {header}
      <form onSubmit={save} noValidate className="flex flex-col gap-4">
        <div className="flex items-end gap-3">
          <button type="button" onClick={() => setEmojiOpen((o) => !o)} aria-label={t("Icon")} aria-expanded={emojiOpen}
            className="tap size-12 shrink-0 rounded-2xl text-2xl grid place-items-center" style={{ background: `var(--hc-${color})` }}>{emoji}</button>
          <label className={`${labelCls} flex-1`}>{t("Habit name")}
            <input value={name} onChange={(e) => { setName(e.target.value); setErr(null); if (!targetTouched) { const m = e.target.value.match(/(\d+)/); setTarget(m && Number(m[1]) > 1 ? m[1] : "1"); } }} required maxLength={80} placeholder={t("e.g. Read 20 pages")} aria-invalid={!!err} className={`${field} ${err ? "border-bad" : ""}`} />
          </label>
        </div>
        {err && <p role="alert" className="text-sm font-semibold text-bad">{err}</p>}
        {emojiOpen && (
          <div className="grid grid-cols-8 gap-1.5" role="radiogroup" aria-label={t("Icon")}>
            {HABIT_EMOJIS.map((x) => (
              <button key={x} type="button" role="radio" aria-checked={emoji === x} onClick={() => { setEmoji(x); setEmojiOpen(false); }}
                className={`tap h-12 rounded-xl text-xl ${emoji === x ? "ring-2 ring-brand bg-brand-soft" : "bg-segment"}`}>{x}</button>
            ))}
          </div>
        )}
        <div className={labelCls}>{t("How many times a day?")}
          <div className="flex flex-wrap gap-2" role="group" aria-label={t("Daily target")}>
            {[1, 5, 10, 25, 50, 100].map((n) => (
              <button key={n} type="button" onClick={() => { setTarget(String(n)); setTargetTouched(true); }} aria-pressed={Number(target) === n}
                className={`tap min-h-12 min-w-12 px-3 rounded-full text-sm font-bold ${Number(target) === n ? "bg-mustard text-[#111] ring-[2.5px] ring-[color:var(--outline)] shadow-[3px_3px_0_var(--hard)]" : "bg-field text-ink ring-2 ring-[color:var(--outline)]/70"}`}>{n}</button>
            ))}
            <input type="number" inputMode="numeric" min={1} max={100000} value={target} aria-label={t("Daily target")}
              onChange={(e) => { setTarget(e.target.value); setTargetTouched(true); }} onFocus={(e) => e.target.select()} placeholder="1"
              className={`${field} !w-24 !min-h-12 text-center font-bold`} />
          </div>
          <span className="text-xs text-muted font-normal">{t("1 = just tick it once. More = count it, like 8 glasses of water.")}</span>
        </div>
        <button type="button" onClick={() => setMore((m) => !m)} aria-expanded={more}
          className="tap self-start min-h-12 -my-1 px-1 text-[15px] font-bold underline underline-offset-4 flex items-center gap-1">
          {more ? t("Fewer options") : t("More options (colour, days, time)")}
          <span aria-hidden="true" className={`transition-transform ${more ? "rotate-180" : ""}`}>▾</span>
        </button>
        {more && <>
        <div className="flex gap-2" role="radiogroup" aria-label={t("Colour")}>
          {HABIT_COLORS.map((c) => (
            <button key={c} type="button" role="radio" aria-checked={color === c} aria-label={c} onClick={() => setColor(c)}
              className={`tap size-12 rounded-full grid place-items-center ${color === c ? "ring-2 ring-offset-2 ring-offset-surface" : ""}`}
              style={{ background: `var(--hc-${c}-s)`, ["--tw-ring-color" as string]: `var(--hc-${c}-s)` }}>
              {color === c && <span className="text-white text-sm font-bold">✓</span>}
            </button>
          ))}
        </div>
        <label className={labelCls}>{t("Unit (optional)")}
          <input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder={t("glasses, pages…")} maxLength={20} className={field} />
        </label>
        <div className={labelCls}>
          <span className="flex justify-between gap-2">{t("Which days?")}
            <button type="button" onClick={() => setDays([0, 1, 2, 3, 4, 5, 6])} className="text-sm font-bold underline underline-offset-4">{t("Every day")}</button>
          </span>
          <div className="grid grid-cols-7 gap-1.5" role="group" aria-label={t("Which days?")}>
            {order.map((d) => (
              <button key={d} type="button" aria-pressed={days.includes(d)} onClick={() => toggle(d)}
                className={`tap h-12 rounded-xl text-xs font-bold ${days.includes(d) ? "bg-mustard text-[#111] ring-[2.5px] ring-[color:var(--outline)]" : "bg-field text-muted ring-2 ring-[color:var(--outline)]/50"}`}>{names[d]}</button>
            ))}
          </div>
        </div>
        <div className={labelCls}>{t("When?")}
          <Pills value={time} onChange={setTime} label={t("When?")} options={TIMES.map(([k, l]) => [k, t(l)])} />
        </div>
        <label className={labelCls}>{t("After I… (optional)")}
          <input value={cue} onChange={(e) => setCue(e.target.value)} maxLength={120} placeholder={t("e.g. brush my teeth")} className={field} />
          <span className="text-xs text-muted font-normal">{t("Tie the new habit to something you already do every day.")}</span>
        </label>
        {onMove && (
          <div className="flex gap-2">
            <button type="button" onClick={() => onMove(-1)} className="tap flex-1 h-12 rounded-xl bg-segment font-semibold text-sm">↑ {t("Move up")}</button>
            <button type="button" onClick={() => onMove(1)} className="tap flex-1 h-12 rounded-xl bg-segment font-semibold text-sm">↓ {t("Move down")}</button>
          </div>
        )}
        </>}
        <div className={`grid ${onRemove ? "grid-cols-[auto_1fr]" : ""} gap-2 pt-1`}>
          {onRemove && <button type="button" onClick={() => { onRemove(); onClose(); }} className="tap h-12 px-4 rounded-2xl bg-bad-soft text-bad font-bold">{t("Remove")}</button>}
          <button className="tap h-14 rounded-full bg-brand font-display text-lg font-bold">{t(habit ? "Save" : "Save habit")}</button>
        </div>
      </form>
    </Sheet>
  );
}
