"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useTasks } from "@/hooks/useTasks";
import { addDays, formatLong, toISODate, todayISO } from "@/lib/dates";
import type { Priority, Repeat, TaskCategory } from "@/lib/types";
import { Pills } from "@/components/Sheet";
import { REMINDS, REPEATS } from "@/components/TaskSheet";
import TaskSearch from "@/components/TaskSearch";
import Timeline from "@/components/Timeline";
import ImportantDates, { KIND_COLOR, datesOn } from "@/components/ImportantDates";
import type { ImportantDate } from "@/lib/types";
import { DURATIONS } from "@/components/TaskSheet";
import TaskRow from "@/components/TaskRow";
import OverdueNudge from "@/components/OverdueNudge";
import Upcoming from "@/components/Upcoming";
import { CategoryPills } from "@/components/TaskSheet";
import { parseTask } from "@/lib/parseTask";
import { useToast } from "@/components/Toast";
import { Card, DayStepper, EmptyState, LoadingRows, PageHeader, Segmented } from "@/components/ui";
import Icon from "@/components/Icon";
import { getLang, locale, t } from "@/lib/t";

const DOW_EN = ["M", "T", "W", "T", "F", "S", "S"];
const DOW_TA = ["தி", "செ", "பு", "வி", "வெ", "ச", "ஞா"];

function mondayOf(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return addDays(iso, -((dt.getDay() + 6) % 7));
}

export default function PlannerPage() {
  const [date, setDate] = useState(todayISO);
  const { tasks, loading, error, update, add, remove, reload } = useTasks(date);
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [time, setTime] = useState("");
  const [repeat, setRepeat] = useState<Repeat>("none");
  const [remind, setRemind] = useState(-1);
  const [more, setMore] = useState(false);
  const [duration, setDuration] = useState(0);
  const [layout, setLayout] = useState<"list" | "timeline">(() => { try { return localStorage.getItem("mlp-plan-layout") === "timeline" ? "timeline" : "list"; } catch { return "list"; } });
  const [searching, setSearching] = useState(false);
  const [tab, setTab] = useState<"day" | "upcoming" | "dates">(() => {
    const q = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("tab") : null;
    return q === "dates" || q === "upcoming" ? q : "day";
  });
  const [category, setCategory] = useState<TaskCategory | "">("");
  // Coming back to Day after changes in Upcoming shows them straight away.
  const openTab = (v: "day" | "upcoming" | "dates") => { setTab(v); if (v === "day") reload(); };
  const toast = useToast();
  const [dates, setDates] = useState<ImportantDate[]>([]);
  const [datesVer, setDatesVer] = useState(0);
  useEffect(() => {
    let alive = true;
    createClient().from("important_dates").select("id,title,kind,start_date,end_date,yearly,remind").then(({ data }) => { if (alive) setDates((data ?? []) as ImportantDate[]); });
    return () => { alive = false; };
  }, [datesVer]);
  const [note, setNote] = useState("");
  const [noteState, setNoteState] = useState<"idle" | "saving" | "saved">("idle");
  const [view, setView] = useState<"week" | "month">("week");
  const [counts, setCounts] = useState<Record<string, { all: number; done: number }>>({});
  const today = todayISO();

  // The days shown in the week strip or month grid.
  const range = useMemo(() => {
    if (view === "week") {
      const start = mondayOf(date);
      return { start, end: addDays(start, 6), cells: Array.from({ length: 7 }, (_, i) => addDays(start, i)) as (string | null)[] };
    }
    const [y, m] = date.split("-").map(Number);
    const first = new Date(y, m - 1, 1);
    const last = new Date(y, m, 0).getDate();
    const cells: (string | null)[] = Array((first.getDay() + 6) % 7).fill(null);
    for (let d = 1; d <= last; d++) cells.push(toISODate(new Date(y, m - 1, d)));
    return { start: toISODate(first), end: toISODate(new Date(y, m - 1, last)), cells };
  }, [view, date]);

  // How many tasks each day has, for the dots on the calendar.
  const doneCount = tasks.filter((x) => x.done).length;
  useEffect(() => {
    let alive = true;
    createClient().from("tasks").select("task_date,done").gte("task_date", range.start).lte("task_date", range.end).then(({ data }) => {
      if (!alive) return;
      const c: Record<string, { all: number; done: number }> = {};
      (data ?? []).forEach((r) => { const x = (c[r.task_date] ??= { all: 0, done: 0 }); x.all++; if (r.done) x.done++; });
      setCounts(c);
    });
    return () => { alive = false; };
  }, [range.start, range.end, tasks.length, doneCount]);

  useEffect(() => {
    let alive = true;
    createClient().from("notes").select("body").eq("note_date", date).maybeSingle().then(({ data }) => {
      if (alive) { setNote(data?.body ?? ""); setNoteState("idle"); }
    });
    return () => { alive = false; };
  }, [date]);

  async function saveNote() {
    setNoteState("saving");
    await createClient().from("notes").upsert({ note_date: date, body: note, updated_at: new Date().toISOString() }, { onConflict: "user_id,note_date" });
    setNoteState("saved");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    // "நாளை 5 மணிக்கு X" works here too; without a day word the task goes on the day being viewed.
    const p = parseTask(title);
    const day = p.day === "today" ? today : p.day === "tomorrow" ? addDays(today, 1) : date;
    const tm = time || p.time || "";
    await add({ title: (p.title || title).trim(), priority, start_time: tm || null, repeat, remind_before: tm && remind >= 0 ? remind : null, duration_min: duration || null, category: category || null, task_date: day });
    if (day !== date) toast(t("Added to {d}", { d: formatLong(day) }));
    setTitle("");
    setTime("");
    setRepeat("none");
    setDuration(0);
    setRemind(-1);
    setCategory("");
  }

  const isToday = date === today;
  const parsed = parseTask(title);
  const done = doneCount;
  const dow = getLang() === "ta" ? DOW_TA : DOW_EN;
  const monthLabel = new Date(date + "T00:00").toLocaleDateString(locale(), { month: "long", year: "numeric" });
  const short = (d: string) => new Date(d + "T00:00").toLocaleDateString(locale(), { day: "numeric", month: "short" });
  const shift = (n: number) => {
    if (view === "week") return setDate((d) => addDays(d, n * 7));
    const [y, m] = date.split("-").map(Number);
    setDate(toISODate(new Date(y, m - 1 + n, 1)));
  };

  return (
    <>
      <PageHeader title={t("Plan")} sub={formatLong(date)} action={
        <div className="flex items-center gap-2 shrink-0">
          {!isToday && <button onClick={() => setDate(today)} className="tap h-12 px-4 rounded-full bg-brand-soft text-brand text-sm font-bold">{t("Today")}</button>}
          <button onClick={() => setSearching(true)} aria-label={t("Search tasks")} className="tap size-12 rounded-full bg-surface shadow-card grid place-items-center text-ink">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
          </button>
        </div>} />
      {searching && <TaskSearch onClose={() => setSearching(false)} onPick={(d) => { setDate(d); setTab("day"); setSearching(false); }} />}

      <div className="mb-4">
        <Segmented label={t("Plan")} value={tab} onChange={openTab} options={[["day", t("Day")], ["upcoming", t("Upcoming")], ["dates", t("Dates")]]} />
      </div>

      {tab === "upcoming" ? <Upcoming onOpenDay={(d) => { setDate(d); openTab("day"); }} /> : (<>
      <Card className="mb-4 flex flex-col gap-3">
        <Segmented label={t("Calendar")} value={view} onChange={setView} options={[["week", t("Week")], ["month", t("Month")]]} />
        <DayStepper label={view === "week" ? `${short(range.start)} – ${short(range.end)}` : monthLabel}
          onPrev={() => shift(-1)} onNext={() => shift(1)} />
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-faint font-semibold">{dow.map((d, i) => <span key={i}>{d}</span>)}</div>
        <div className="grid grid-cols-7 gap-1">
          {range.cells.map((d, i) => {
            if (!d) return <span key={i} />;
            const c = counts[d];
            const sel = d === date;
            const marks = datesOn(dates, d);
            return (
              <button key={d} onClick={() => setDate(d)} aria-pressed={sel}
                aria-label={`${formatLong(d)}${c ? ` · ${t("{a} of {b} done", { a: c.done, b: c.all })}` : ""}`}
                className={`tap flex flex-col items-center justify-center gap-1 rounded-2xl font-bold ${view === "week" ? "h-16" : "h-12"}
                  ${sel ? "bg-brand text-white" : d === today ? "bg-brand-soft text-brand" : "hover:bg-segment"}`}>
                <span className="text-sm">{Number(d.slice(8))}</span>
                <span className="flex items-center gap-0.5 h-1.5">
                  {marks.slice(0, 2).map((m) => <span key={m.id} className="h-1.5 w-3 rounded-full" style={{ background: `var(--hc-${KIND_COLOR[m.kind]}-s)` }} />)}
                  {!marks.length && <span className={`size-1.5 rounded-full ${!c ? "bg-transparent" : sel ? "bg-white" : c.done === c.all ? "bg-good" : "bg-accent"}`} />}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      {datesOn(dates, date).length > 0 && (
        <div className="flex flex-wrap gap-2 mb-3">
          {datesOn(dates, date).map((m) => (
            <span key={m.id} className="rounded-full px-3 py-1.5 text-sm font-bold" style={{ background: `var(--hc-${KIND_COLOR[m.kind]})`, color: `var(--hc-${KIND_COLOR[m.kind]}-s)` }}>{m.title}</span>
          ))}
        </div>
      )}

      {tab === "dates" ? <ImportantDates list={dates} onChange={() => setDatesVer((v) => v + 1)} /> : (<>
      {isToday && <div className="mb-4"><OverdueNudge today={today} onOpen={() => openTab("upcoming")} /></div>}
      <Card className="mb-4">
        <form onSubmit={submit} className="flex flex-col gap-3">
          <div className="flex gap-2">
            <label className="sr-only" htmlFor="new-task">{t("New task")}</label>
            <input id="new-task" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t("Add a task…")} maxLength={200}
              className="flex-1 min-w-0 h-12 rounded-xl border border-line bg-surface px-4 outline-none focus:border-brand" />
            <button disabled={!title.trim()} aria-label={t("Add")} className="tap size-12 rounded-xl bg-brand text-white grid place-items-center shrink-0 disabled:opacity-50"><Icon name="plus" /></button>
          </div>
          {(parsed.day || parsed.time) && (
            <p className="-mt-1 text-sm font-semibold text-brand flex flex-wrap gap-x-3" aria-live="polite">
              {parsed.day && <span>📅 {t(parsed.day === "tomorrow" ? "Tomorrow" : "Today")}</span>}
              {parsed.time && !time && <span>🕔 {parsed.time}</span>}
            </p>
          )}
          <button type="button" onClick={() => setMore((m) => !m)} aria-expanded={more}
            className="tap self-start min-h-12 -my-1 px-1 text-[15px] font-semibold text-brand flex items-center gap-1">
            {more ? t("Fewer options") : t("More options (time, priority, category)")}
            <span aria-hidden="true" className={`transition-transform ${more ? "rotate-180" : ""}`}>▾</span>
          </button>
          {more && (
            <div className="flex flex-col gap-3">
              <label className="flex flex-col gap-1.5 text-sm font-semibold">{t("Time")}
                <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="h-12 w-40 rounded-xl border border-line bg-surface px-3 text-ink font-normal" />
              </label>
              <div className="flex flex-col gap-1.5 text-sm font-semibold">{t("Priority")}
                <Pills value={priority} onChange={setPriority} label={t("Priority")} options={[["high", t("high")], ["medium", t("medium")], ["low", t("low")]]} />
              </div>
              <div className="flex flex-col gap-1.5 text-sm font-semibold">{t("Category")}
                <CategoryPills value={category} onChange={setCategory} />
              </div>
              <div className="flex flex-col gap-1.5 text-sm font-semibold">{t("How long?")}
                <Pills value={duration} onChange={setDuration} label={t("How long?")} options={DURATIONS} />
              </div>
              <div className="flex flex-col gap-1.5 text-sm font-semibold">{t("Repeat")}
                <Pills value={repeat} onChange={setRepeat} label={t("Repeat")} options={REPEATS.map(([k, l]) => [k, t(l)])} />
              </div>
              <div className="flex flex-col gap-1.5 text-sm font-semibold">{t("Reminder")}
                {(time || parsed.time) ? <Pills value={remind} onChange={setRemind} label={t("Reminder")} options={REMINDS.map(([k, l]) => [k, t(l)])} />
                  : <p className="text-sm text-muted font-normal">{t("Set a time to get a reminder.")}</p>}
              </div>
            </div>
          )}
        </form>
      </Card>

      {error && <p role="alert" className="text-sm text-bad mb-3">{error}</p>}

      <Card className="mb-4">
        <div className="flex flex-col gap-2.5 mb-2">
          <div className="flex justify-between items-baseline gap-2">
            <h2 className="card-title">{isToday ? t("Today's tasks") : t("Tasks")}</h2>
            <span className="text-sm text-muted">{t("{a} of {b} done", { a: done, b: tasks.length })}</span>
          </div>
          <div>
            <Segmented label={t("View")} value={layout} onChange={(v) => { setLayout(v); try { localStorage.setItem("mlp-plan-layout", v); } catch {} }}
              options={[["list", t("List")], ["timeline", t("Timeline")]]} />
          </div>
        </div>
        {!loading && layout === "timeline" && (
          <>
            <Timeline tasks={tasks} isToday={isToday} onEdit={update} onDelete={remove}
              onPickHour={(tm) => { setTime(tm); setMore(true); document.getElementById("new-task")?.focus(); }} />
            {tasks.some((x) => !x.start_time) && <p className="text-sm font-bold mt-4 mb-1">{t("No time set")}</p>}
          </>
        )}
        {loading ? <LoadingRows rows={2} /> : layout === "timeline" ? (
          <ul>
            {tasks.filter((x) => !x.start_time).map((task) => (
              <TaskRow key={task.id} task={task} onToggle={() => update(task.id, { done: !task.done })}
                onEdit={(patch) => update(task.id, patch)} onDelete={() => remove(task.id)} />
            ))}
          </ul>
        ) : tasks.length === 0 ? (
          <EmptyState icon="calendar" title={t("No tasks for this day.")} text={t("Add one above. Tap a day on the calendar to plan ahead.")} />
        ) : (
          <ul>
            {tasks.map((task) => (
              <TaskRow key={task.id} task={task} onToggle={() => update(task.id, { done: !task.done })}
                onEdit={(patch) => update(task.id, patch)} onDelete={() => remove(task.id)} />
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <div className="flex justify-between items-baseline mb-2">
          <label htmlFor="day-note" className="font-bold">{t("Notes")}</label>
          <span className="text-xs text-muted">{noteState === "saving" ? t("Saving…") : noteState === "saved" ? t("Saved") : ""}</span>
        </div>
        <textarea id="day-note" value={note} onChange={(e) => { setNote(e.target.value); setNoteState("idle"); }} onBlur={saveNote}
          rows={4} placeholder={t("Personal notes for this day…")} className="w-full rounded-xl border border-line bg-surface p-3 resize-y outline-none focus:border-brand" />
      </Card>
      </>)}
      </>)}
    </>
  );
}
