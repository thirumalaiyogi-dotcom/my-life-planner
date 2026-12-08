"use client";

import { useState } from "react";
import type { Task } from "@/lib/types";
import { PriorityChip } from "./ui";
import TaskSheet from "./TaskSheet";
import FocusTimer from "./FocusTimer";
import { t } from "@/lib/t";
import Icon from "./Icon";
import { haptic } from "@/lib/haptic";

/** One task: tick it, or tap it to edit (title, date, time, repeat, reminder) or delete. */
export default function TaskRow({ task, onToggle, onEdit, onDelete }: {
  task: Task;
  onToggle: () => void;
  onEdit?: (patch: Partial<Task>) => void;
  onDelete?: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [focusing, setFocusing] = useState(false);
  const meta = task.start_time || task.focus_min || task.priority === "high" || (task.repeat && task.repeat !== "none") || task.remind_before != null;

  return (
    <li className="item-in flex items-center gap-2 min-h-16 py-2 border-b border-line last:border-b-0">
      <button type="button" role="checkbox" aria-checked={task.done} onClick={() => { haptic(task.done ? "tap" : "success"); onToggle(); }} aria-label={t("Done: {x}", { x: task.title })}
        className="tap size-12 -ml-1.5 shrink-0 grid place-items-center rounded-full">
        <span className={`size-8 rounded-full grid place-items-center border-2 transition-colors ${task.done ? "pop bg-good border-good text-white" : "border-check hover:border-brand"}`}>
          {task.done && <Icon name="tick" size={16} stroke={3.2} />}
        </span>
      </button>
      <button type="button" onClick={() => onEdit && setEditing(true)} disabled={!onEdit} aria-label={onEdit ? t("Edit {x}", { x: task.title }) : undefined}
        className="flex-1 min-w-0 text-left min-h-12 flex flex-col justify-center">
        <span className={`text-base break-words ${task.done ? "line-through text-faint" : ""}`}>{task.title}</span>
        {meta && (
          <span className="flex flex-wrap items-center gap-1.5 mt-1">
            {task.start_time && <span className="text-xs font-bold text-muted bg-segment px-2 py-0.5 rounded-md">{task.start_time.slice(0, 5)}{task.duration_min ? ` · ${task.duration_min}m` : ""}</span>}
            {!!task.focus_min && <span className="text-xs font-bold text-good bg-good-soft px-2 py-0.5 rounded-md">⏱ {task.focus_min}m</span>}
            {task.remind_before != null && <span className="text-muted bg-segment p-1 rounded-md" role="img" aria-label={t("Reminder")}><Icon name="bell" size={12} stroke={2.4} /></span>}
            {task.repeat && task.repeat !== "none" && <span className="text-xs font-bold text-brand bg-brand-soft px-2 py-0.5 rounded-md">↻ {t({ daily: "Every day", weekly: "Every week", monthly: "Every month" }[task.repeat])}</span>}
            {task.priority === "high" && <PriorityChip p={task.priority} />}
          </span>
        )}
      </button>
      {onEdit && (
        <button onClick={() => { haptic("select"); onEdit({ starred: !task.starred }); }} aria-pressed={!!task.starred} aria-label={t("Top 3: {x}", { x: task.title })}
          className={`tap size-12 shrink-0 rounded-full grid place-items-center ${task.starred ? "text-streak" : "text-faint hover:text-streak"}`}>
          <Icon name="star" size={20} fill={!!task.starred} className={task.starred ? "pop" : ""} />
        </button>
      )}
      {onEdit && (
        <button onClick={() => setEditing(true)} aria-label={t("Edit {x}", { x: task.title })} className="tap size-12 -mr-1.5 shrink-0 rounded-full hidden min-[360px]:grid place-items-center text-faint hover:text-brand hover:bg-brand-soft">
          <Icon name="pen" size={18} />
        </button>
      )}
      {editing && onEdit && (
        <TaskSheet task={task} onClose={() => setEditing(false)} onSave={onEdit} onDelete={() => onDelete?.()} onFocus={() => setFocusing(true)} />
      )}
      {focusing && onEdit && (
        <FocusTimer taskId={task.id} title={task.title} focusMin={task.focus_min ?? 0}
          onClose={(added) => { setFocusing(false); if (added) onEdit({ focus_min: (task.focus_min ?? 0) + added }); }} />
      )}
    </li>
  );
}
