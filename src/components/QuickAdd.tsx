"use client";

import { withinFreeLimit } from "@/lib/pro";
import { useEffect, useState } from "react";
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
import { parseTask } from "@/lib/parseTask";
import { useAppMode } from "@/lib/mode";
import { TASK_EXAMPLE, TASK_IDEAS, useRole } from "@/lib/role";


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
  const [more, setMore] = useState(false);
  const [whenTouched, setWhenTouched] = useState(false);
  const toast = useToast();
  const simple = useAppMode() === "simple";
  const role = useRole() ?? "other";
  const IDEAS = TASK_IDEAS[role]; // one-tap ideas that fit the person
  // "நாளை 5 மணிக்கு client call" → day + time are picked up from the words (unless set by hand below).
  const parsed = parseTask(title);
  const effWhen: When = whenTouched || !parsed.day ? when : parsed.day;
  const effTime = time || parsed.time || "";

  function open() {
    haptic("tap");
    setTitle(""); setWhen("today"); setDate(todayISO()); setTime(""); setError(null); setWhenTouched(false); setMore(!simple);
    setMode("task");
  }

  // Other parts of the page (e.g. the quick-add bar on Home) can open this sheet.
  useEffect(() => {
    const h = () => open();
    window.addEventListener("mlp-quickadd", h);
    return () => window.removeEventListener("mlp-quickadd", h);
  });

  // Desktop shortcut: press N anywhere (not while typing) to add.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key.toLowerCase() !== "n" || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      if (document.querySelector('[role="dialog"]')) return;
      e.preventDefault(); open();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  async function saveTask(e: React.FormEvent) {
    e.preventDefault();
    const name = (parsed.title || title).trim();
    if (!name) { setError(t("Please type what you need to do.")); haptic("warn"); return; }
    const day = effWhen === "today" ? todayISO() : effWhen === "tomorrow" ? addDays(todayISO(), 1) : date;
    if (!day) { setError(t("Please pick a date.")); return; }
    setBusy(true);
    const { error: err } = await createClient().from("tasks").insert({ title: name, priority: "medium", start_time: effTime || null, task_date: day });
    setBusy(false);
    if (err) { setError(err.message); return; }
    haptic("success");
    setMode("closed");
    toast(day === todayISO() ? t("Task added for today") : t("Task added"));
    onTaskAdded();
  }

  async function saveHabit(d: HabitDraft) {
    if (!(await withinFreeLimit("habits"))) return;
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
      <button onClick={open} aria-label={t("Add a task or habit")} data-tour="add" title={t("Add (shortcut: N)")}
        className="tap hidden md:flex shrink-0 h-12 pl-5 pr-6 rounded-full bg-brand text-white font-bold text-base shadow-card items-center gap-2">
        <Icon name="plus" size={24} stroke={2.6} />{t("Add")}
      </button>
      {/* Phone: floating button. Portalled to <body> so page animations can't move it. */}
      {createPortal(
        <button onClick={open} aria-label={t("Add a task or habit")} data-tour="add"
          className="tap md:hidden fixed z-30 right-4 bottom-[calc(6.25rem+env(safe-area-inset-bottom))] size-16 rounded-full bg-brand grid place-items-center">
          <Icon name="plus" size={32} stroke={3} />
        </button>,
        document.body,
      )}

      <Sheet open={mode === "task"} title={t("Add")} onClose={() => setMode("closed")}>
        {switcher("task")}
        <form onSubmit={saveTask} noValidate className="flex flex-col gap-4">
          <label className={labelCls}>{t("What do you need to do?")}
            <input autoFocus value={title} onChange={(e) => { setTitle(e.target.value); setError(null); }} maxLength={200}
              placeholder={t(TASK_EXAMPLE[role])} aria-invalid={!!error} aria-describedby={error ? "qa-err" : undefined}
              className={`${field} font-normal ${error ? "border-bad" : ""}`} />
          </label>
          <div className="flex gap-2 overflow-x-auto -mx-5 px-5 pb-1 [scrollbar-width:none]" role="group" aria-label={t("Ideas")}>
            {IDEAS.map((x) => (
              <button key={x} type="button" onClick={() => { setTitle(t(x)); setError(null); haptic("select"); }}
                className="tap shrink-0 whitespace-nowrap min-h-12 px-4 rounded-full bg-segment text-sm font-semibold text-ink">{t(x)}</button>
            ))}
          </div>
          {(parsed.day || parsed.time) && !more && (
            <p className="-mt-2 text-sm font-semibold text-brand flex flex-wrap gap-x-3" aria-live="polite">
              <span>📅 {t(effWhen === "tomorrow" ? "Tomorrow" : effWhen === "pick" ? "Pick a date" : "Today")}</span>
              {effTime && <span>🕔 {effTime}</span>}
            </p>
          )}
          <button type="button" onClick={() => setMore((m) => !m)} aria-expanded={more}
            className="tap self-start min-h-12 -my-1 px-1 text-[15px] font-semibold text-brand flex items-center gap-1">
            {more ? t("Fewer options") : t("More options (day, time)")}
            <span aria-hidden="true" className={`transition-transform ${more ? "rotate-180" : ""}`}>▾</span>
          </button>
          {more && (
            <>
              <div className={labelCls}>
                <span>{t("When?")}</span>
                <Pills label={t("When?")} value={effWhen} onChange={(v) => { setWhen(v); setWhenTouched(true); }} options={[["today", t("Today")], ["tomorrow", t("Tomorrow")], ["pick", t("Pick a date")]]} />
                {effWhen === "pick" && <input type="date" value={date} min={todayISO()} onChange={(e) => setDate(e.target.value)} aria-label={t("Date")} className={`${field} font-normal`} />}
              </div>
              <label className={labelCls}>{t("Time (optional)")}
                <input type="time" value={effTime} onChange={(e) => setTime(e.target.value)} className={`${field} font-normal`} />
              </label>
            </>
          )}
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
