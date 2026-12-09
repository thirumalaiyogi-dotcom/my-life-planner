"use client";

import { useState } from "react";
import type { Task } from "@/lib/types";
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

  const repeat = task.repeat && task.repeat !== "none" ? t({ daily: "Every day", weekly: "Every week", monthly: "Every month" }[task.repeat]) : null;
  const high = task.priority === "high";

  return (
    <li className="item-in flex items-start gap-1 min-h-14 border-b border-line last:border-b-0">
      <button type="button" role="checkbox" aria-checked={task.done} onClick={() => { haptic(task.done ? "tap" : "success"); onToggle(); }} aria-label={t("Done: {x}", { x: task.title })}
        className="tap size-12 -ml-2.5 mt-0.5 shrink-0 grid place-items-center rounded-full">
        <span className={`size-[22px] rounded-full grid place-items-center border-[1.5px] transition-colors ${task.done ? "pop bg-brand border-brand text-white" : high ? "border-bad" : "border-check hover:border-brand"}`}>
          {task.done && <Icon name="tick" size={13} stroke={3.4} />}
        </span>
      </button>
      <button type="button" onClick={() => onEdit && setEditing(true)} disabled={!onEdit} aria-label={onEdit ? t("Edit {x}", { x: task.title }) : undefined}
        className="flex-1 min-w-0 text-left min-h-12 py-3 flex flex-col justify-center gap-0.5">
        <span className={`text-[15px] leading-snug break-words transition-colors ${task.done ? "text-faint" : "text-ink"}`}>
          {task.starred && <Icon name="star" size={13} fill className="inline -mt-0.5 mr-1 text-streak sm:hidden" />}{task.title}
        </span>
        {meta && (
          <span className={`flex flex-wrap items-center gap-x-1.5 text-xs ${task.done ? "text-faint" : "text-muted"}`}>
            {[
              task.start_time && <span key="t" className="tabular-nums">{task.start_time.slice(0, 5)}{task.duration_min ? ` · ${task.duration_min}m` : ""}</span>,
              task.remind_before != null && <span key="b" role="img" aria-label={t("Reminder")}><Icon name="bell" size={12} stroke={2.2} className="-mt-0.5" /></span>,
              repeat && <span key="r">↻ {repeat}</span>,
              !!task.focus_min && <span key="f" className="text-good">⏱ {task.focus_min}m</span>,
              high && <span key="p" className="font-semibold text-bad">{t("high")}</span>,
            ].filter(Boolean).flatMap((el, i) => (i ? [<span key={"d" + i} aria-hidden="true" className="text-faint">·</span>, el] : [el]))}
          </span>
        )}
      </button>
      {onEdit && (
        <button onClick={() => { haptic("select"); onEdit({ starred: !task.starred }); }} aria-pressed={!!task.starred} aria-label={t("Top 3: {x}", { x: task.title })}
          className={`tap size-12 -mr-1.5 shrink-0 rounded-full hidden sm:grid place-items-center ${task.starred ? "text-streak" : "text-faint hover:text-streak"}`}>
          <Icon name="star" size={20} fill={!!task.starred} className={task.starred ? "pop" : ""} />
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
