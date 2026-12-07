"use client";

import { useState } from "react";
import type { Task } from "@/lib/types";
import { PriorityChip } from "./ui";
import { t } from "@/lib/t";

export default function TaskRow({ task, onToggle, onRename, onDelete }: {
  task: Task;
  onToggle: () => void;
  onRename?: (title: string) => void;
  onDelete?: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task.title);

  return (
    <li className="flex items-center gap-3 min-h-16 py-2 border-b border-line last:border-b-0">
      <input type="checkbox" checked={task.done} onChange={onToggle} aria-label={t("Done: {x}", { x: task.title })}
        className="size-6 accent-brand shrink-0" />
      {editing && onRename ? (
        <form className="flex-1" onSubmit={(e) => { e.preventDefault(); if (draft.trim()) onRename(draft.trim()); setEditing(false); }}>
          <input autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={() => setEditing(false)} maxLength={200}
            aria-label={t("Task title")} className="w-full h-10 rounded-lg border border-brand px-2" />
        </form>
      ) : (
        <button type="button" onClick={() => onRename && setEditing(true)} disabled={!onRename}
          className={`flex-1 text-left text-base min-h-11 ${task.done ? "line-through text-faint" : ""}`}>
          {task.title}
        </button>
      )}
      {task.start_time && (
        <span className="text-[11px] font-bold text-muted bg-line px-2 py-1 rounded-lg">{task.start_time.slice(0, 5)}</span>
      )}
      {task.priority === "high" && <PriorityChip p={task.priority} />}
      {onDelete && (
        <button onClick={onDelete} aria-label={t("Delete {x}", { x: task.title })} className="size-10 grid place-items-center text-faint hover:text-bad">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      )}
    </li>
  );
}
