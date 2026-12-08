"use client";

import { useEffect, useState } from "react";
import type { Task } from "@/lib/types";
import TaskSheet from "./TaskSheet";
import FocusTimer from "./FocusTimer";
import { t } from "@/lib/t";

const HOUR = 60; // px per hour

function minutes(time: string) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

/** Time blocking: the day as an hour grid with each timed task drawn as a block. Tap an empty hour to plan it. */
export default function Timeline({ tasks, isToday, onEdit, onDelete, onPickHour }: {
  tasks: Task[];
  isToday: boolean;
  onEdit: (id: string, patch: Partial<Task>) => void;
  onDelete: (id: string) => void;
  onPickHour: (time: string) => void;
}) {
  const [open, setOpen] = useState<Task | null>(null);
  const [focus, setFocus] = useState<Task | null>(null);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(id);
  }, []);

  const timed = tasks.filter((x) => x.start_time).map((x) => {
    const s = minutes(x.start_time!);
    return { task: x, s, e: s + (x.duration_min || 30), lane: 0 };
  }).sort((a, b) => a.s - b.s);
  // Side-by-side lanes for blocks that overlap.
  const laneEnds: number[] = [];
  for (const b of timed) {
    let l = laneEnds.findIndex((end) => end <= b.s);
    if (l < 0) { l = laneEnds.length; laneEnds.push(0); }
    laneEnds[l] = b.e;
    b.lane = l;
  }
  const lanes = Math.max(1, laneEnds.length);
  const h0 = Math.min(6, ...timed.map((b) => Math.floor(b.s / 60)));
  const h1 = Math.max(22, ...timed.map((b) => Math.ceil(b.e / 60)));
  const hours = Array.from({ length: h1 - h0 }, (_, i) => h0 + i);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const busy = timed.reduce((s, b) => s + (b.e - b.s), 0);

  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-muted">{t("Planned: {h} · Tap an empty hour to add a task there.", { h: busy >= 60 ? `${Math.floor(busy / 60)}h ${busy % 60 ? `${busy % 60}m` : ""}` : `${busy}m` })}</p>
      <div className="relative" style={{ height: hours.length * HOUR }}>
        {hours.map((h, i) => (
          <button key={h} type="button" onClick={() => onPickHour(`${String(h).padStart(2, "0")}:00`)}
            aria-label={t("Add a task at {x}", { x: `${String(h).padStart(2, "0")}:00` })}
            className="absolute inset-x-0 flex items-start gap-2 border-t border-line hover:bg-segment/60 text-left" style={{ top: i * HOUR, height: HOUR }}>
            <span className="w-11 shrink-0 text-[11px] font-semibold text-faint -mt-2 bg-surface pr-1">{String(h).padStart(2, "0")}:00</span>
          </button>
        ))}
        {isToday && nowMin >= h0 * 60 && nowMin <= h1 * 60 && (
          <div className="absolute left-11 right-0 h-0.5 bg-bad z-10 pointer-events-none" style={{ top: ((nowMin - h0 * 60) / 60) * HOUR }}>
            <span className="absolute -left-1.5 -top-1 size-2.5 rounded-full bg-bad" />
          </div>
        )}
        {timed.map((b) => {
          const top = ((b.s - h0 * 60) / 60) * HOUR;
          const height = Math.max(26, ((b.e - b.s) / 60) * HOUR - 2);
          return (
            <button key={b.task.id} type="button" onClick={() => setOpen(b.task)}
              className={`tap absolute rounded-xl px-2 py-1 text-left overflow-hidden shadow-card border-l-4 ${b.task.done ? "bg-good-soft border-good" : b.task.priority === "high" ? "bg-bad-soft border-bad" : "bg-brand-soft border-brand"}`}
              style={{ top, height, left: `calc(3rem + (100% - 3rem) * ${b.lane / lanes})`, width: `calc((100% - 3rem) / ${lanes} - 4px)` }}>
              <span className={`block text-sm font-bold leading-tight truncate ${b.task.done ? "line-through text-faint" : "text-ink"}`}>{b.task.starred ? "⭐ " : ""}{b.task.title}</span>
              {height > 40 && <span className="block text-[11px] text-muted">{b.task.start_time!.slice(0, 5)} · {b.e - b.s}m</span>}
            </button>
          );
        })}
      </div>
      {open && (
        <TaskSheet task={open} onClose={() => setOpen(null)} onSave={(p) => onEdit(open.id, p)} onDelete={() => onDelete(open.id)}
          onFocus={() => setFocus(open)} />
      )}
      {focus && (
        <FocusTimer taskId={focus.id} title={focus.title} focusMin={focus.focus_min ?? 0}
          onClose={(added) => { if (added) onEdit(focus.id, { focus_min: (focus.focus_min ?? 0) + added }); setFocus(null); }} />
      )}
    </div>
  );
}
