"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useHabits } from "@/hooks/useHabits";
import { toISODate } from "@/lib/dates";
import HabitCheck from "@/components/HabitCheck";
import { Card, PageHeader } from "@/components/ui";

const DOW = ["M", "T", "W", "T", "F", "S", "S"];

export default function HabitsPage() {
  const { habits, loading, error, today, valueOn, stats, setValue, reload } = useHabits();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [target, setTarget] = useState(1);
  const [unit, setUnit] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [month, setMonth] = useState(() => today.slice(0, 7)); // YYYY-MM

  const selected = habits.find((h) => h.id === selectedId) ?? habits[0];

  async function addHabit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const { error } = await createClient().from("habits").insert({ name: name.trim(), target, unit: unit.trim() || null });
    if (!error) {
      setName("");
      setTarget(1);
      setUnit("");
      setShowForm(false);
      reload();
    }
  }

  async function archiveHabit(id: string) {
    await createClient().from("habits").update({ archived: true }).eq("id", id);
    setSelectedId(null);
    reload();
  }

  const calendar = useMemo(() => {
    const [y, m] = month.split("-").map(Number);
    const first = new Date(y, m - 1, 1);
    const daysInMonth = new Date(y, m, 0).getDate();
    const lead = (first.getDay() + 6) % 7; // Monday-first
    const cells: ({ iso: string; day: number } | null)[] = Array(lead).fill(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push({ iso: toISODate(new Date(y, m - 1, d)), day: d });
    return { cells, label: first.toLocaleDateString("en-IN", { month: "long", year: "numeric" }), daysInMonth };
  }, [month]);

  function shiftMonth(n: number) {
    const [y, m] = month.split("-").map(Number);
    setMonth(toISODate(new Date(y, m - 1 + n, 1)).slice(0, 7));
  }

  const sel = selected ? stats[selected.id] : undefined;
  const monthPct = useMemo(() => {
    if (!sel) return 0;
    const elapsed = calendar.cells.filter((c) => c && c.iso <= today).length;
    if (elapsed === 0) return 0;
    const done = calendar.cells.filter((c) => c && c.iso <= today && sel.done.has(c.iso)).length;
    return Math.round((done / elapsed) * 100);
  }, [sel, calendar, today]);

  return (
    <>
      <PageHeader title="Habits" action={
        <button onClick={() => setShowForm((s) => !s)} className="h-11 px-4 rounded-full bg-brand text-white font-bold text-sm">
          {showForm ? "Cancel" : "+ New habit"}
        </button>
      } />

      {error && <p role="alert" className="text-sm text-bad mb-3">{error}</p>}

      {showForm && (
        <Card className="mb-4">
          <form onSubmit={addHabit} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-sm font-semibold">Habit name
              <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} placeholder="e.g. Read 20 pages"
                className="h-11 rounded-xl border border-line px-3 font-normal" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1 text-sm font-semibold">Daily target
                <input type="number" min={1} max={100000} value={target} onChange={(e) => setTarget(Number(e.target.value) || 1)}
                  className="h-11 rounded-xl border border-line px-3 font-normal" />
              </label>
              <label className="flex flex-col gap-1 text-sm font-semibold">Unit (optional)
                <input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="glasses, pages…" maxLength={20}
                  className="h-11 rounded-xl border border-line px-3 font-normal" />
              </label>
            </div>
            <button className="h-12 rounded-2xl bg-brand text-white font-bold">Save habit</button>
          </form>
        </Card>
      )}

      {loading ? <p className="text-muted">Loading…</p> : habits.length === 0 ? (
        <Card><p className="text-muted">No habits yet. Tap “New habit” to create your first one.</p></Card>
      ) : (
        <div className="flex flex-col gap-2.5">
          {habits.map((h) => {
            const s = stats[h.id];
            return (
              <Card key={h.id} className={`flex items-center gap-3 ${selected?.id === h.id ? "ring-2 ring-brand" : ""}`}>
                <button onClick={() => setSelectedId(h.id)} className="flex-1 text-left min-h-11">
                  <span className="block font-bold">{h.name}</span>
                  <span className="block text-xs text-muted">
                    {s.current}-day streak · target {h.target}{h.unit ? ` ${h.unit}` : ""}
                  </span>
                </button>
                <HabitCheck habit={h} value={valueOn(h.id, today)} onChange={(v) => setValue(h.id, today, v)} />
              </Card>
            );
          })}
        </div>
      )}

      {selected && sel && (
        <>
          <Card className="mt-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs text-muted font-semibold tracking-wide">HABIT CALENDAR</p>
                <h2 className="text-lg font-bold">{selected.name}</h2>
              </div>
              <span className="text-xs font-bold text-warn bg-amber-50 px-2.5 py-1.5 rounded-xl">{sel.current} days</span>
            </div>
            <div className="flex items-center justify-between">
              <button onClick={() => shiftMonth(-1)} aria-label="Previous month" className="size-11 rounded-xl text-brand font-bold">‹</button>
              <span className="font-semibold">{calendar.label}</span>
              <button onClick={() => shiftMonth(1)} aria-label="Next month" className="size-11 rounded-xl text-brand font-bold">›</button>
            </div>
            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] text-faint font-semibold">
              {DOW.map((d, i) => <span key={i}>{d}</span>)}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {calendar.cells.map((c, i) => {
                if (!c) return <span key={i} />;
                const done = sel.done.has(c.iso);
                const future = c.iso > today;
                const isToday = c.iso === today;
                return (
                  <button key={i} disabled={future}
                    onClick={() => setValue(selected.id, c.iso, done ? 0 : selected.target)}
                    aria-label={`${c.iso}: ${done ? "done" : "not done"}`}
                    className={`h-10 rounded-xl text-xs font-bold
                      ${done ? "bg-brand text-white" : future ? "text-[#9e9db0]" : "bg-line text-muted"}
                      ${isToday ? "ring-2 ring-streak" : ""}`}>
                    {c.day}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-muted">Tap a past day to fix a missed check-in.</p>
          </Card>
          <div className="grid grid-cols-3 gap-2.5 mt-3">
            <Card><p className="text-xl font-extrabold">{sel.current}</p><p className="text-xs text-muted">Current streak</p></Card>
            <Card><p className="text-xl font-extrabold">{sel.longest}</p><p className="text-xs text-muted">Longest streak</p></Card>
            <Card><p className="text-xl font-extrabold">{monthPct}%</p><p className="text-xs text-muted">This month</p></Card>
          </div>
          <button onClick={() => archiveHabit(selected.id)} className="mt-4 text-sm text-bad font-semibold min-h-11">
            Remove “{selected.name}”
          </button>
        </>
      )}
    </>
  );
}
