"use client";

import { useState } from "react";
import type { Task } from "@/lib/types";
import { PriorityChip } from "./ui";
import { useConfirm } from "./Confirm";
import { t } from "@/lib/t";

export default function TaskRow({ task, onToggle, onRename, onDelete }: {
  task: Task;
  onToggle: () => void;
  onRename?: (title: string) => void;
  onDelete?: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task.title);
  const confirm = useConfirm();

  async function del() {
    if (await confirm({ title: t("Delete this task?"), text: task.title })) onDelete?.();
  }

  return (
    <li className="flex items-center gap-3 min-h-16 py-2 border-b border-line last:border-b-0">
      <button type="button" role="checkbox" aria-checked={task.done} onClick={onToggle} aria-label={t("Done: {x}", { x: task.title })}
        className={`tap size-8 shrink-0 rounded-full grid place-items-center border-2 transition-colors ${task.done ? "pop bg-good border-good text-white" : "border-check"}`}>
        {task.done && <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>}
      </button>
      {editing && onRename ? (
        <form className="flex-1 min-w-0" onSubmit={(e) => { e.preventDefault(); if (draft.trim()) onRename(draft.trim()); setEditing(false); }}>
          <input autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={() => setEditing(false)} maxLength={200}
            aria-label={t("Task title")} className="w-full h-11 rounded-xl border-2 border-brand px-3 bg-surface" />
        </form>
      ) : (
        <button type="button" onClick={() => onRename && setEditing(true)} disabled={!onRename}
          className="flex-1 min-w-0 text-left min-h-11 flex flex-col justify-center">
          <span className={`text-base break-words ${task.done ? "line-through text-faint" : ""}`}>{task.title}</span>
          {(task.start_time || task.priority === "high") && (
            <span className="flex items-center gap-1.5 mt-1">
              {task.start_time && <span className="text-xs font-bold text-muted bg-segment px-2 py-0.5 rounded-md">{task.start_time.slice(0, 5)}</span>}
              {task.priority === "high" && <PriorityChip p={task.priority} />}
            </span>
          )}
        </button>
      )}
      {onDelete && (
        <button onClick={del} aria-label={t("Delete {x}", { x: task.title })} className="tap size-10 shrink-0 rounded-full grid place-items-center text-faint hover:text-bad hover:bg-bad-soft">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
        </button>
      )}
    </li>
  );
}
