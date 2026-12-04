"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useTasks } from "@/hooks/useTasks";
import { addDays, formatLong, todayISO } from "@/lib/dates";
import type { Priority } from "@/lib/types";
import TaskRow from "@/components/TaskRow";
import { Card, PageHeader } from "@/components/ui";

export default function PlannerPage() {
  const [date, setDate] = useState(todayISO);
  const { tasks, loading, error, update, add, remove } = useTasks(date);
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [time, setTime] = useState("");
  const [note, setNote] = useState("");
  const [noteState, setNoteState] = useState<"idle" | "saving" | "saved">("idle");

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
    await add({ title: title.trim(), priority, start_time: time || null });
    setTitle("");
    setTime("");
  }

  const isToday = date === todayISO();
  const done = tasks.filter((t) => t.done).length;

  return (
    <>
      <PageHeader title="Daily planner" sub={isToday ? "Today" : undefined} />

      <div className="flex items-center justify-between bg-white rounded-2xl px-2 mb-4">
        <button onClick={() => setDate((d) => addDays(d, -1))} aria-label="Previous day" className="size-11 text-brand font-bold text-xl">‹</button>
        <div className="text-center">
          <p className="font-bold">{formatLong(date)}</p>
          {!isToday && <button onClick={() => setDate(todayISO())} className="text-xs text-brand font-semibold">Back to today</button>}
        </div>
        <button onClick={() => setDate((d) => addDays(d, 1))} aria-label="Next day" className="size-11 text-brand font-bold text-xl">›</button>
      </div>

      <Card className="mb-4">
        <form onSubmit={submit} className="flex flex-col gap-3">
          <label className="sr-only" htmlFor="new-task">New task</label>
          <input id="new-task" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a task…" maxLength={200}
            className="h-12 rounded-xl border border-line px-4" />
          <div className="flex flex-wrap gap-2 items-center">
            <fieldset className="flex gap-1.5">
              <legend className="sr-only">Priority</legend>
              {(["high", "medium", "low"] as Priority[]).map((p) => (
                <button key={p} type="button" onClick={() => setPriority(p)} aria-pressed={priority === p}
                  className={`h-10 px-3 rounded-xl text-sm font-semibold capitalize border ${priority === p ? "bg-brand text-white border-brand" : "border-line text-muted"}`}>
                  {p}
                </button>
              ))}
            </fieldset>
            <label className="flex items-center gap-2 text-sm text-muted">Time
              <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="h-10 rounded-xl border border-line px-2 text-ink" />
            </label>
            <button className="h-10 px-5 rounded-xl bg-brand text-white font-bold ml-auto">Add</button>
          </div>
        </form>
      </Card>

      {error && <p role="alert" className="text-sm text-bad mb-3">{error}</p>}

      <Card className="mb-4">
        <div className="flex justify-between items-baseline mb-1">
          <h2 className="font-bold">Tasks</h2>
          <span className="text-sm text-muted">{done} of {tasks.length} done</span>
        </div>
        {loading ? <p className="text-muted py-3">Loading…</p> : tasks.length === 0 ? (
          <p className="text-muted py-3">No tasks for this day.</p>
        ) : (
          <ul>
            {tasks.map((t) => (
              <TaskRow key={t.id} task={t} onToggle={() => update(t.id, { done: !t.done })}
                onRename={(title) => update(t.id, { title })} onDelete={() => remove(t.id)} />
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <div className="flex justify-between items-baseline mb-2">
          <label htmlFor="day-note" className="font-bold">Notes</label>
          <span className="text-xs text-muted">{noteState === "saving" ? "Saving…" : noteState === "saved" ? "Saved" : ""}</span>
        </div>
        <textarea id="day-note" value={note} onChange={(e) => { setNote(e.target.value); setNoteState("idle"); }} onBlur={saveNote}
          rows={5} placeholder="Personal notes for this day…" className="w-full rounded-xl border border-line p-3 resize-y" />
      </Card>
    </>
  );
}
