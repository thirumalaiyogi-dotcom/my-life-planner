"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { createClient } from "@/lib/supabase/client";
import { addDays, todayISO } from "@/lib/dates";
import Sheet, { Pills, field, labelCls } from "./Sheet";
import HabitSheet, { type HabitDraft } from "./HabitSheet";
import { Segmented } from "./ui";
import Icon from "./Icon";
import { useToast } from "./Toast";
import { haptic } from "@/lib/haptic";
import { t } from "@/lib/t";

/** One-tap ideas, so a student (or anyone) can add a common task without typing much. */
const IDEAS = ["Homework", "Study for 1 hour", "Revise today's notes", "Prepare for exam", "Project work", "Pay a bill", "Call family", "Buy groceries"];

type When = "today" | "tomorrow" | "pick";

/** The big "+ Add" button on Home: opens a simple sheet to add a task or a habit. */
export default function QuickAdd({ onTaskAdded, onHabitAdded }: { onTaskAdded: () => void; onHabitAdded: () => void }) {
  const [mode, setMode] = useState<"closed" | "task" | "habit">("closed");
  const [title, setTitle] = useState("");
  const [when, setWhen] = useState<When>("today");
  const [date, setDate] = useState(todayISO());
  const [time, setTime] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  function open() {
    haptic("tap");
    setTitle(""); setWhen("today"); setDate(todayISO()); setTime(""); setError(null);
    setMode("task");
  }

  async function saveTask(e: React.FormEvent) {
    e.preventDefault();
    const name = title.trim();
    if (!name) { setError(t("Please type what you need to do.")); haptic("warn"); return; }
    const day = when === "today" ? todayISO() : when === "tomorrow" ? addDays(todayISO(), 1) : date;
    if (!day) { setError(t("Please pick a date.")); return; }
    setBusy(true);
    const { error: err } = await createClient().from("tasks").insert({ title: name, priority: "medium", start_time: time || null, task_date: day });
    setBusy(false);
    if (err) { setError(err.message); return; }
    haptic("success");
    setMode("closed");
    toast(day === todayISO() ? t("Task added for today") : t("Task added"));
    onTaskAdded();
  }

  async function saveHabit(d: HabitDraft) {
    const { error: err } = await createClient().from("habits").insert({ ...d, sort: 999 });
    if (err) { toast(err.message, "info"); return; }
    haptic("success");
    setMode("closed");
    toast(t("Habit added"));
    onHabitAdded();
  }

  const switcher = (value: "task" | "habit") => (
    <Segmented label={t("What do you want to add?")} value={value} onChange={(v) => setMode(v)}
      options={[["task", t("Task")], ["habit", t("Habit")]]} />
  );

  return (
    <>
      {/* Desktop: a normal button in the page header. */}
      <button onClick={open} aria-label={t("Add a task or habit")}
        className="tap hidden md:flex shrink-0 h-12 pl-5 pr-6 rounded-full bg-brand text-white font-bold text-base shadow-card items-center gap-2 hover:bg-brand-dark">
        <Icon name="plus" size={24} stroke={2.6} />{t("Add")}
      </button>
      {/* Phone: floating button. Portalled to <body> so page animations can't move it. */}
      {createPortal(
        <button onClick={open} aria-label={t("Add a task or habit")}
          className="tap md:hidden fixed z-30 right-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] h-14 pl-5 pr-6 rounded-full bg-brand text-white font-bold text-base shadow-float flex items-center gap-2">
          <Icon name="plus" size={24} stroke={2.6} />{t("Add")}
        </button>,
        document.body,
      )}

      <Sheet open={mode === "task"} title={t("Add")} onClose={() => setMode("closed")}>
        {switcher("task")}
        <form onSubmit={saveTask} noValidate className="flex flex-col gap-4">
          <label className={labelCls}>{t("What do you need to do?")}
            <input autoFocus value={title} onChange={(e) => { setTitle(e.target.value); setError(null); }} maxLength={200}
              placeholder={t("e.g. Maths homework")} aria-invalid={!!error} aria-describedby={error ? "qa-err" : undefined}
              className={`${field} font-normal ${error ? "border-bad" : ""}`} />
          </label>
          <div className="flex gap-2 overflow-x-auto -mx-5 px-5 pb-1 [scrollbar-width:none]" role="group" aria-label={t("Ideas")}>
            {IDEAS.map((x) => (
              <button key={x} type="button" onClick={() => { setTitle(t(x)); setError(null); haptic("select"); }}
                className="tap shrink-0 whitespace-nowrap min-h-12 px-4 rounded-full bg-segment text-sm font-semibold text-ink">{t(x)}</button>
            ))}
          </div>
          <div className={labelCls}>
            <span>{t("When?")}</span>
            <Pills label={t("When?")} value={when} onChange={setWhen} options={[["today", t("Today")], ["tomorrow", t("Tomorrow")], ["pick", t("Pick a date")]]} />
            {when === "pick" && <input type="date" value={date} min={todayISO()} onChange={(e) => setDate(e.target.value)} aria-label={t("Date")} className={`${field} font-normal`} />}
          </div>
          <label className={labelCls}>{t("Time (optional)")}
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={`${field} font-normal`} />
          </label>
          {error && <p id="qa-err" role="alert" className="text-sm font-semibold text-bad">{error}</p>}
          <button disabled={busy} className="tap h-14 rounded-2xl bg-brand text-white font-bold text-base disabled:opacity-60">{busy ? t("Saving…") : t("Add task")}</button>
        </form>
      </Sheet>

      {mode === "habit" && (
        <HabitSheet onClose={() => setMode("closed")} onSave={saveHabit} header={switcher("habit")} />
      )}
    </>
  );
}
