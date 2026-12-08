"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useHabits } from "@/hooks/useHabits";
import { isDue, toISODate } from "@/lib/dates";
import HabitSheet, { type HabitDraft } from "@/components/HabitSheet";
import HabitPacks from "@/components/HabitPacks";
import HabitCard from "@/components/HabitCard";
import { useToast } from "@/components/Toast";
import type { Habit } from "@/lib/types";
import { Card, EmptyState, LoadingRows, PageHeader, ProgressBar, SubTabs } from "@/components/ui";
import { useConfirm } from "@/components/Confirm";
import Icon from "@/components/Icon";
import { getLang, locale, t } from "@/lib/t";

const DOW_EN = ["M", "T", "W", "T", "F", "S", "S"];
const DOW_TA = ["தி", "செ", "பு", "வி", "வெ", "ச", "ஞா"];

export default function HabitsPage() {
  const { habits, loading, error, today, valueOn, stats, setValue, reload } = useHabits();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Habit | null>(null);
  const [packs, setPacks] = useState(false);
  const toast = useToast();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [month, setMonth] = useState(() => today.slice(0, 7)); // YYYY-MM

  const confirm = useConfirm();
  const selected = habits.find((h) => h.id === selectedId) ?? habits[0];

  async function addHabit(d: HabitDraft) {
    const sort = habits.reduce((m, h) => Math.max(m, h.sort ?? 0), 0) + 1;
    const { error } = await createClient().from("habits").insert({ ...d, sort });
    if (!error) reload();
  }

  async function saveHabit(id: string, d: HabitDraft) {
    await createClient().from("habits").update(d).eq("id", id);
    reload();
  }

  async function moveHabit(id: string, dir: -1 | 1) {
    const i = habits.findIndex((h) => h.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= habits.length) return;
    const list = [...habits];
    [list[i], list[j]] = [list[j], list[i]];
    const supabase = createClient();
    await Promise.all(list.map((h, k) => (h.sort === k + 1 ? null : supabase.from("habits").update({ sort: k + 1 }).eq("id", h.id))));
    reload();
  }

  async function archiveHabit(id: string, name: string) {
    if (!(await confirm({ title: t("Remove this habit?"), text: t("“{x}” will be hidden. Your past check-ins are kept.", { x: name }), confirm: t("Remove") }))) return;
    await createClient().from("habits").update({ archived: true }).eq("id", id);
    setSelectedId(null);
    reload();
    toast(t("Habit removed"), "success", { label: t("Undo"), run: async () => {
      await createClient().from("habits").update({ archived: false }).eq("id", id);
      reload();
    } });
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
    const elapsed = calendar.cells.filter((c) => c && c.iso <= today && isDue(selected?.days, c.iso)).length;
    if (elapsed === 0) return 0;
    const done = calendar.cells.filter((c) => c && c.iso <= today && isDue(selected?.days, c.iso) && sel.done.has(c.iso)).length;
    return Math.round((done / elapsed) * 100);
  }, [sel, selected, calendar, today]);

  const dueToday = habits.filter((h) => isDue(h.days, today));
  const doneToday = dueToday.filter((h) => valueOn(h.id, today) >= h.target).length;

  return (
    <>
      <PageHeader title={t("Habits")} action={
        <div className="flex gap-2 shrink-0">
          <button onClick={() => setPacks(true)} aria-label={t("Ready habit packs")} className="tap size-12 rounded-full grid place-items-center bg-surface shadow-card text-brand"><Icon name="sparkle" size={20} /></button>
          <button onClick={() => setShowForm(true)} aria-label={t("New habit")} className="tap h-12 px-3 sm:px-4 rounded-full font-bold text-sm flex items-center gap-1.5 bg-brand text-white">
            <Icon name="plus" size={20} /><span className="hidden sm:inline">{t("New habit")}</span>
          </button>
        </div>
      } />
      <SubTabs label={t("Habits")} current="/habits" items={[["/habits", t("Daily habits")], ["/track", t("Health & growth")]]} />

      {error && <p role="alert" className="text-sm text-bad mb-3">{error}</p>}

      {packs && <HabitPacks onClose={() => setPacks(false)} onAdded={reload} />}
      {showForm && <HabitSheet onClose={() => setShowForm(false)} onSave={addHabit} />}
      {editing && <HabitSheet key={editing.id} habit={editing} onClose={() => setEditing(null)} onSave={(d) => saveHabit(editing.id, d)}
        onMove={(dir) => moveHabit(editing.id, dir)} onRemove={() => archiveHabit(editing.id, editing.name)} />}

      {loading ? <LoadingRows /> : habits.length === 0 ? (
        <Card><EmptyState icon="leaf" title={t("No habits yet.")} text={t("Start with one small habit, like drinking water.")}
          action={<div className="flex flex-col gap-2 items-center"><button onClick={() => setPacks(true)} className="tap mt-1 h-12 px-4 rounded-xl bg-brand-soft text-brand font-bold">{t("Pick from ready packs")}</button><button onClick={() => setShowForm(true)} className="tap mt-1 h-12 px-4 rounded-xl bg-brand text-white font-bold">{t("New habit")}</button></div>} /></Card>
      ) : (
        <>
          <Card className="mb-3 flex items-center gap-4">
            <div className="flex-1">
              <p className="text-sm text-muted font-semibold">{t("Today")}</p>
              <p className="text-xl font-extrabold">{t("{a} of {b} done", { a: doneToday, b: dueToday.length })}</p>
            </div>
            <div className="w-32"><ProgressBar value={dueToday.length ? (doneToday / dueToday.length) * 100 : 0} label={t("Today")} color="bg-good" /></div>
          </Card>
          <ul className="stagger grid lg:grid-cols-2 gap-3 items-start">
            {habits.map((h, i) => (
              <li key={h.id}>
                <HabitCard habit={h} index={i} done={stats[h.id].done} today={today} value={valueOn(h.id, today)} current={stats[h.id].current}
                  onChange={(v) => setValue(h.id, today, v)} onEdit={() => setEditing(h)} selected={selected?.id === h.id} onSelect={() => setSelectedId(h.id)} />
              </li>
            ))}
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
              <button onClick={() => shiftMonth(-1)} aria-label={t("Previous month")} className="tap size-12 rounded-full text-brand font-bold text-xl hover:bg-brand-soft">‹</button>
              <span className="font-semibold">{calendar.label}</span>
              <button onClick={() => shiftMonth(1)} aria-label={t("Next month")} className="tap size-12 rounded-full text-brand font-bold text-xl hover:bg-brand-soft">›</button>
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
                    className={`tap h-12 rounded-full text-xs font-bold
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
          <button onClick={() => archiveHabit(selected.id, selected.name)} className="tap mt-4 px-3 rounded-xl text-sm text-bad font-semibold min-h-12 hover:bg-bad-soft">
            {t("Remove “{x}”", { x: selected.name })}
          </button>
        </>
      )}
    </>
  );
}
