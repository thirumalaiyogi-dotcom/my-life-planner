"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useHabits } from "@/hooks/useHabits";
import { addDays, toISODate } from "@/lib/dates";
import HabitCheck from "@/components/HabitCheck";
import { Card, EmptyState, LoadingRows, PageHeader, ProgressBar } from "@/components/ui";
import { useConfirm } from "@/components/Confirm";
import Icon from "@/components/Icon";
import { getLang, locale, t } from "@/lib/t";

const DOW_EN = ["M", "T", "W", "T", "F", "S", "S"];
const DOW_TA = ["தி", "செ", "பு", "வி", "வெ", "ச", "ஞா"];

export default function HabitsPage() {
  const { habits, loading, error, today, valueOn, stats, setValue, reload } = useHabits();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [target, setTarget] = useState(1);
  const [unit, setUnit] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [month, setMonth] = useState(() => today.slice(0, 7)); // YYYY-MM

  const confirm = useConfirm();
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

  async function archiveHabit(id: string, name: string) {
    if (!(await confirm({ title: t("Remove this habit?"), text: t("“{x}” will be hidden. Your past check-ins are kept.", { x: name }), confirm: t("Remove") }))) return;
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
    return { cells, label: first.toLocaleDateString(locale(), { month: "long", year: "numeric" }), daysInMonth };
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

  const doneToday = habits.filter((h) => valueOn(h.id, today) >= h.target).length;
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));

  return (
    <>
      <PageHeader title={t("Habits")} action={
        <button onClick={() => setShowForm((s) => !s)} className={`tap h-11 px-4 rounded-full font-bold text-sm flex items-center gap-1.5 ${showForm ? "bg-segment text-ink" : "bg-brand text-white"}`}>
          {!showForm && <Icon name="plus" size={18} />}{t(showForm ? "Cancel" : "New habit")}
        </button>
      } />

      {error && <p role="alert" className="text-sm text-bad mb-3">{error}</p>}

      {showForm && (
        <Card className="mb-4 sheet-in">
          <form onSubmit={addHabit} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-sm font-semibold">{t("Habit name")}
              <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} placeholder={t("e.g. Read 20 pages")}
                className="h-12 rounded-xl border border-line bg-surface px-3 font-normal outline-none focus:border-brand" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1 text-sm font-semibold">{t("Daily target")}
                <input type="number" min={1} max={100000} value={target} onChange={(e) => setTarget(Number(e.target.value) || 1)}
                  className="h-12 rounded-xl border border-line bg-surface px-3 font-normal outline-none focus:border-brand" />
              </label>
              <label className="flex flex-col gap-1 text-sm font-semibold">{t("Unit (optional)")}
                <input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder={t("glasses, pages…")} maxLength={20}
                  className="h-12 rounded-xl border border-line bg-surface px-3 font-normal outline-none focus:border-brand" />
              </label>
            </div>
            <button className="tap h-12 rounded-2xl bg-brand text-white font-bold">{t("Save habit")}</button>
          </form>
        </Card>
      )}

      {loading ? <LoadingRows /> : habits.length === 0 ? (
        <Card><EmptyState emoji="🌱" title={t("No habits yet.")} text={t("Start with one small habit, like drinking water.")}
          action={!showForm && <button onClick={() => setShowForm(true)} className="tap mt-1 h-11 px-4 rounded-xl bg-brand text-white font-bold">{t("New habit")}</button>} /></Card>
      ) : (
        <>
          <Card className="mb-3 flex items-center gap-4">
            <div className="flex-1">
              <p className="text-sm text-muted font-semibold">{t("Today")}</p>
              <p className="text-xl font-extrabold">{t("{a} of {b} done", { a: doneToday, b: habits.length })}</p>
            </div>
            <div className="w-32"><ProgressBar value={(doneToday / habits.length) * 100} label={t("Today")} color="bg-good" /></div>
          </Card>
          <ul className="grid sm:grid-cols-2 gap-2.5">
            {habits.map((h) => {
              const s = stats[h.id];
              return (
                <li key={h.id}>
                  <Card className={`flex items-center gap-3 h-full transition-shadow ${selected?.id === h.id ? "ring-2 ring-brand" : ""}`}>
                    <button onClick={() => setSelectedId(h.id)} aria-pressed={selected?.id === h.id} className="flex-1 min-w-0 text-left min-h-11">
                      <span className="block font-bold break-words">{h.name}</span>
                      <span className="block text-xs text-muted mt-0.5">
                        {s.current > 0 ? `🔥 ${t("{n}-day streak", { n: s.current })}` : t("Daily habit")}{h.target > 1 ? ` · ${h.target}${h.unit ? ` ${h.unit}` : ""}` : ""}
                      </span>
                      <span className="flex gap-1 mt-2" aria-hidden="true">
                        {week.map((d) => <span key={d} className={`h-1.5 flex-1 max-w-6 rounded-full ${s.done.has(d) ? "bg-good" : "bg-line"}`} />)}
                      </span>
                    </button>
                    <HabitCheck habit={h} value={valueOn(h.id, today)} onChange={(v) => setValue(h.id, today, v)} />
                  </Card>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {selected && sel && (
        <>
          <Card className="mt-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs text-muted font-semibold tracking-wide">{t("HABIT CALENDAR")}</p>
                <h2 className="text-lg font-bold break-words">{selected.name}</h2>
              </div>
              <span className="text-xs font-bold text-warn bg-warn-soft px-2.5 py-1.5 rounded-xl shrink-0">🔥 {t("{n} days", { n: sel.current })}</span>
            </div>
            <div className="flex items-center justify-between">
              <button onClick={() => shiftMonth(-1)} aria-label={t("Previous month")} className="tap size-11 rounded-full text-brand font-bold text-xl hover:bg-brand-soft">‹</button>
              <span className="font-semibold">{calendar.label}</span>
              <button onClick={() => shiftMonth(1)} aria-label={t("Next month")} className="tap size-11 rounded-full text-brand font-bold text-xl hover:bg-brand-soft">›</button>
            </div>
            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] text-faint font-semibold">
              {(getLang() === "ta" ? DOW_TA : DOW_EN).map((d, i) => <span key={i}>{d}</span>)}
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
                    aria-label={`${c.iso}: ${t(done ? "done" : "not done")}`}
                    className={`tap h-10 rounded-full text-xs font-bold
                      ${done ? "bg-good text-white" : future ? "text-faint" : "bg-segment text-muted"}
                      ${isToday ? "ring-2 ring-streak" : ""}`}>
                    {c.day}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-muted">{t("Tap a past day to fix a missed check-in.")}</p>
          </Card>
          <div className="grid grid-cols-3 gap-2.5 mt-3">
            <Card className="text-center"><p className="text-xl font-extrabold">{sel.current}</p><p className="text-xs text-muted">{t("Current streak")}</p></Card>
            <Card className="text-center"><p className="text-xl font-extrabold">{sel.longest}</p><p className="text-xs text-muted">{t("Longest streak")}</p></Card>
            <Card className="text-center"><p className="text-xl font-extrabold">{monthPct}%</p><p className="text-xs text-muted">{t("This month")}</p></Card>
          </div>
          <button onClick={() => archiveHabit(selected.id, selected.name)} className="tap mt-4 px-3 rounded-xl text-sm text-bad font-semibold min-h-11 hover:bg-bad-soft">
            {t("Remove “{x}”", { x: selected.name })}
          </button>
        </>
      )}
    </>
  );
}
