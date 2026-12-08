"use client";

import { useState } from "react";
import type { Task } from "@/lib/types";
import { PriorityChip } from "./ui";
import TaskSheet from "./TaskSheet";
import { t } from "@/lib/t";

/** One task: tick it, or tap it to edit (title, date, time, repeat, reminder) or delete. */
export default function TaskRow({ task, onToggle, onEdit, onDelete }: {
  task: Task;
  onToggle: () => void;
  onEdit?: (patch: Partial<Task>) => void;
  onDelete?: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const meta = task.start_time || task.priority === "high" || (task.repeat && task.repeat !== "none") || task.remind_before != null;

  return (
    <li className="flex items-center gap-3 min-h-16 py-2 border-b border-line last:border-b-0">
      <button type="button" role="checkbox" aria-checked={task.done} onClick={onToggle} aria-label={t("Done: {x}", { x: task.title })}
        className={`tap size-8 shrink-0 rounded-full grid place-items-center border-2 transition-colors ${task.done ? "pop bg-good border-good text-white" : "border-check"}`}>
        {task.done && <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>}
      </button>
      <button type="button" onClick={() => onEdit && setEditing(true)} disabled={!onEdit} aria-label={onEdit ? t("Edit {x}", { x: task.title }) : undefined}
        className="flex-1 min-w-0 text-left min-h-11 flex flex-col justify-center">
        <span className={`text-base break-words ${task.done ? "line-through text-faint" : ""}`}>{task.title}</span>
        {meta && (
          <span className="flex flex-wrap items-center gap-1.5 mt-1">
            {task.start_time && <span className="text-xs font-bold text-muted bg-segment px-2 py-0.5 rounded-md">{task.start_time.slice(0, 5)}</span>}
            {task.remind_before != null && <span className="text-xs" aria-label={t("Reminder")}>🔔</span>}
            {task.repeat && task.repeat !== "none" && <span className="text-xs font-bold text-brand bg-brand-soft px-2 py-0.5 rounded-md">↻ {t({ daily: "Every day", weekly: "Every week", monthly: "Every month" }[task.repeat])}</span>}
            {task.priority === "high" && <PriorityChip p={task.priority} />}
          </span>
        )}
      </button>
      {onEdit && (
        <button onClick={() => setEditing(true)} aria-label={t("Edit {x}", { x: task.title })} className="tap size-10 shrink-0 rounded-full grid place-items-center text-faint hover:text-brand hover:bg-brand-soft">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" /></svg>
        </button>
      )}
      {editing && onEdit && (
        <TaskSheet task={task} onClose={() => setEditing(false)} onSave={onEdit} onDelete={() => onDelete?.()} />
      )}
    </li>
  );
}
