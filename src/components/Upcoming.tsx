"use client";

import { useState } from "react";
import { useUpcoming } from "@/hooks/useUpcoming";
import type { Task, TaskCategory } from "@/lib/types";
import { addDays } from "@/lib/dates";
import { TASK_CATS } from "@/lib/taskCats";
import TaskRow from "./TaskRow";
import { Card, EmptyState, LoadingRows } from "./ui";
import { haptic } from "@/lib/haptic";
import { locale, t } from "@/lib/t";

type Filter = "all" | "top" | "high" | TaskCategory;
type Group = { key: string; title: string; tasks: Task[]; late?: boolean };

/** Every open task in one list: Overdue, Today, Tomorrow, This week, Later, with simple filters. */
/** Colour of each group's heading tag. */
const GROUP_BG: Record<string, string> = { late: "var(--bad)", today: "#ffc93c", tomorrow: "#9be27a", week: "#c9b8ff" };

export default function Upcoming({ onOpenDay }: { onOpenDay: (date: string) => void }) {
  const { tasks, loading, update, remove, moveAll, today } = useUpcoming();
  const [filter, setFilter] = useState<Filter>("all");

  const shown = tasks.filter((x) =>
    filter === "all" ? true : filter === "top" ? x.starred : filter === "high" ? x.priority === "high" : x.category === filter);
  const byDate = [...shown].sort((a, b) => a.task_date.localeCompare(b.task_date));
  const tomorrow = addDays(today, 1), weekEnd = addDays(today, 6);
  const groups: Group[] = [
    { key: "late", title: t("Overdue"), tasks: byDate.filter((x) => x.task_date < today), late: true },
    { key: "today", title: t("Today"), tasks: byDate.filter((x) => x.task_date === today) },
    { key: "tomorrow", title: t("Tomorrow"), tasks: byDate.filter((x) => x.task_date === tomorrow) },
    { key: "week", title: t("This week"), tasks: byDate.filter((x) => x.task_date > tomorrow && x.task_date <= weekEnd) },
    { key: "later", title: t("Later"), tasks: byDate.filter((x) => x.task_date > weekEnd) },
  ].filter((g) => g.tasks.length > 0);

  // Only offer the category chips that are actually used.
  const usedCats = TASK_CATS.filter(([k]) => tasks.some((x) => x.category === k));
  const chips: [Filter, string][] = [
    ["all", t("All")],
    ...(tasks.some((x) => x.starred) ? [["top", `★ ${t("Top 3")}`] as [Filter, string]] : []),
    ...(tasks.some((x) => x.priority === "high") ? [["high", t("High priority")] as [Filter, string]] : []),
    ...usedCats.map(([k, l, e]) => [k, `${e} ${t(l)}`] as [Filter, string]),
  ];
  const label = (d: string) => new Date(d + "T00:00").toLocaleDateString(locale(), { weekday: "short", day: "numeric", month: "short" });
  const late = tasks.filter((x) => x.task_date < today);

  if (loading) return <Card><LoadingRows rows={3} /></Card>;
  return (
    <div className="flex flex-col gap-4">
      {chips.length > 1 && (
        <div role="radiogroup" aria-label={t("Filter")} className="flex gap-2 overflow-x-auto -mx-1 px-1 pb-1 no-scrollbar">
          {chips.map(([k, l]) => (
            <button key={k} type="button" role="radio" aria-checked={filter === k} onClick={() => { haptic("select"); setFilter(k); }}
              className={`tap shrink-0 min-h-11 px-4 rounded-full text-sm font-semibold whitespace-nowrap ${filter === k ? "bg-mustard text-[#111] font-bold ring-[2.5px] ring-[color:var(--outline)]" : "bg-surface shadow-card text-ink"}`}>{l}</button>
          ))}
        </div>
      )}

      {groups.length === 0 ? (
        <Card>
          <EmptyState icon="calendar" title={filter === "all" ? t("Nothing coming up") : t("No tasks match this filter.")}
            text={filter === "all" ? t("Tap a day in Day view, or use + Add on Home.") : undefined} />
        </Card>
      ) : groups.map((g) => (
        <section key={g.key} aria-labelledby={`up-${g.key}`}>
          <div className="flex items-center justify-between gap-3 mb-2 min-h-11">
            <h2 id={`up-${g.key}`} className="rounded-full px-3.5 py-1.5 text-[15px] leading-tight font-bold ring-[2.5px] ring-[color:var(--outline)] shadow-[3px_3px_0_var(--hard)]"
              style={{ background: GROUP_BG[g.key] ?? "var(--surface)", color: g.late ? "#fff" : g.key === "later" ? "var(--ink)" : "#111" }}>
              {g.late ? "! " : ""}{g.title} <span className="tabular-nums">({g.tasks.length})</span>
            </h2>
            {g.late && filter === "all" && late.length > 0 && (
              <button onClick={() => moveAll(late.map((x) => x.id), today)} className="tap min-h-11 px-3 -mr-2 rounded-xl text-[15px] font-semibold text-brand hover:bg-brand-soft">
                {t("Move all to today")}
              </button>
            )}
            {!g.late && g.key !== "later" && g.key !== "week" && (
              <button onClick={() => onOpenDay(g.key === "today" ? today : tomorrow)} className="tap min-h-11 px-3 -mr-2 rounded-xl text-[15px] font-semibold text-brand hover:bg-brand-soft">
                {t("Open day")}
              </button>
            )}
          </div>
          <ul className="mt-1">
              {g.tasks.map((task) => (
                <TaskRow card key={task.id} task={task}
                  dateLabel={g.key === "today" || g.key === "tomorrow" ? undefined : label(task.task_date)} overdue={g.late}
                  onToggle={() => update(task.id, { done: !task.done })}
                  onEdit={(patch) => update(task.id, patch)} onDelete={() => remove(task.id)} />
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
