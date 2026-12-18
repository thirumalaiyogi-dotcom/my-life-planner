"use client";

import { useState } from "react";
import type { Priority, Repeat, Step, Task, TaskCategory } from "@/lib/types";
import Steps from "./Steps";
import { TASK_CATS } from "@/lib/taskCats";
import Sheet, { Pills, field, labelCls } from "./Sheet";
import { addDays, todayISO } from "@/lib/dates";
import { t } from "@/lib/t";
import { SwitchRow } from "./ui";
import { useAppMode } from "@/lib/mode";

export const REPEATS: [Repeat, string][] = [["none", "Once"], ["daily", "Every day"], ["weekly", "Every week"], ["monthly", "Every month"]];
export const DURATIONS: [number, string][] = [[0, "—"], [15, "15m"], [30, "30m"], [45, "45m"], [60, "1h"], [90, "1½h"], [120, "2h"]];
export const REMINDS: [number, string][] = [[-1, "No reminder"], [0, "At start"], [10, "10 min before"], [30, "30 min before"], [60, "1 hour before"]];

/** Edit a task: title, date, time, priority, repeat and reminder. */
export default function TaskSheet({ task, onClose, onSave, onDelete, onFocus }: {
  task: Task;
  onClose: () => void;
  onSave: (patch: Partial<Task>) => void;
  onDelete: () => void;
  onFocus?: () => void;
}) {
  const [title, setTitle] = useState(task.title);
  const [date, setDate] = useState(task.task_date);
  const [time, setTime] = useState(task.start_time?.slice(0, 5) ?? "");
  const [priority, setPriority] = useState<Priority>(task.priority);
  const [repeat, setRepeat] = useState<Repeat>(task.repeat ?? "none");
  const [remind, setRemind] = useState<number>(task.remind_before ?? -1);
  const [duration, setDuration] = useState<number>(task.duration_min ?? 0);
  const [starred, setStarred] = useState(!!task.starred);
  const [category, setCategory] = useState<TaskCategory | "">(task.category ?? "");
  const [steps, setSteps] = useState<Step[]>(task.subtasks ?? []);
  const full = useAppMode() === "full";
  const custom = (task.repeat ?? "none") !== "none" || task.remind_before != null || !!task.duration_min || task.priority !== "medium" || !!task.starred || !!task.category;
  const [more, setMore] = useState(full || custom);

  function save(e?: React.FormEvent) {
    e?.preventDefault();
    if (!title.trim()) return;
    const patch: Partial<Task> = {};
    if (title.trim() !== task.title) patch.title = title.trim();
    if (date !== task.task_date) patch.task_date = date;
    if ((time || null) !== (task.start_time?.slice(0, 5) ?? null)) patch.start_time = time || null;
    if (priority !== task.priority) patch.priority = priority;
    if (repeat !== (task.repeat ?? "none")) patch.repeat = repeat;
    const rb = time && remind >= 0 ? remind : null;
    if (rb !== (task.remind_before ?? null)) patch.remind_before = rb;
    if ((duration || null) !== (task.duration_min ?? null)) patch.duration_min = duration || null;
    if (starred !== !!task.starred) patch.starred = starred;
    if ((category || null) !== (task.category ?? null)) patch.category = category || null;
    if (JSON.stringify(steps) !== JSON.stringify(task.subtasks ?? [])) patch.subtasks = steps;
    if (Object.keys(patch).length) onSave(patch);
    onClose();
  }

  const tomorrow = addDays(todayISO(), 1);
  return (
    <Sheet open title={t("Edit task")} onClose={onClose}>
      <form onSubmit={save} className="flex flex-col gap-4">
        <label className={labelCls}>{t("Task title")}
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} className={field} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className={labelCls}>{t("Date")}
            <input type="date" value={date} onChange={(e) => setDate(e.target.value || task.task_date)} className={field} />
          </label>
          <label className={labelCls}>{t("Time")}
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={field} />
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setDate(todayISO())} className="tap min-h-12 px-3.5 rounded-full bg-field text-ink ring-2 ring-[color:var(--outline)] text-sm font-bold">{t("Today")}</button>
          <button type="button" onClick={() => setDate(tomorrow)} className="tap min-h-12 px-3.5 rounded-full bg-field text-ink ring-2 ring-[color:var(--outline)] text-sm font-bold">{t("Tomorrow")}</button>
          <button type="button" onClick={() => setDate(addDays(date, 7))} className="tap min-h-12 px-3.5 rounded-full bg-field text-ink ring-2 ring-[color:var(--outline)] text-sm font-bold">{t("+1 week")}</button>
          {time && <button type="button" onClick={() => setTime("")} className="tap min-h-12 px-3.5 rounded-full bg-segment text-ink ring-2 ring-[color:var(--outline)]/60 text-sm font-bold">{t("No time")}</button>}
        </div>
        <Steps steps={steps} onChange={setSteps} />
        <button type="button" onClick={() => setMore((m) => !m)} aria-expanded={more}
          className="tap self-start min-h-12 -my-1 px-1 text-[15px] font-bold underline underline-offset-4 flex items-center gap-1">
          {more ? t("Fewer options") : t("More options (category, repeat, reminder)")}
          <span aria-hidden="true" className={`transition-transform ${more ? "rotate-180" : ""}`}>▾</span>
        </button>
        {more && <>
        <div className={labelCls}>{t("Category")}
          <CategoryPills value={category} onChange={setCategory} />
        </div>
        <div className={labelCls}>{t("Repeat")}
          <Pills value={repeat} onChange={setRepeat} label={t("Repeat")} options={REPEATS.map(([k, l]) => [k, t(l)])} />
        </div>
        <div className={labelCls}>{t("Reminder")}
          {time
            ? <Pills value={remind} onChange={setRemind} label={t("Reminder")} options={REMINDS.map(([k, l]) => [k, t(l)])} />
            : <p className="text-sm text-muted font-normal">{t("Set a time to get a reminder.")}</p>}
        </div>
        <div className={labelCls}>{t("How long?")}
          <Pills value={duration} onChange={setDuration} label={t("How long?")} options={DURATIONS} />
        </div>
        <SwitchRow on={starred} onChange={setStarred} label={t("One of today's top 3")} icon="star" />
        <div className={labelCls}>{t("Priority")}
          <Pills value={priority} onChange={setPriority} label={t("Priority")} options={[["high", t("high")], ["medium", t("medium")], ["low", t("low")]]} />
        </div>
        </>}
        {onFocus && !task.done && (
          <button type="button" onClick={() => { onClose(); onFocus(); }} className="tap h-13 rounded-full bg-[#9be27a] text-[#111] ring-[2.5px] ring-[color:var(--outline)] shadow-[4px_4px_0_var(--hard)] font-bold flex items-center justify-center gap-2">
            <span aria-hidden="true">▶</span>{t("Start 25 min focus")}{task.focus_min ? ` · ${task.focus_min}m` : ""}
          </button>
        )}
        <div className="grid grid-cols-[auto_1fr] gap-2 pt-1">
          <button type="button" onClick={() => { onDelete(); onClose(); }} className="tap h-14 px-5 rounded-full bg-field text-bad ring-[2.5px] ring-[color:var(--outline)] font-bold">{t("Delete")}</button>
          <button className="tap h-14 rounded-full bg-brand font-display text-lg font-bold">{t("Save")}</button>
        </div>
      </form>
    </Sheet>
  );
}

/** Category chips: none, or one of the five. */
export function CategoryPills({ value, onChange }: { value: TaskCategory | ""; onChange: (v: TaskCategory | "") => void }) {
  return <Pills value={value} onChange={onChange} label={t("Category")}
    options={[["", t("None")], ...TASK_CATS.map(([k, l, e]) => [k, `${e} ${t(l)}`] as [TaskCategory, string])]} />;
}
