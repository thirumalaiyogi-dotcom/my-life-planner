"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useHabits } from "@/hooks/useHabits";
import { formatLong, toISODate } from "@/lib/dates";
import Sheet from "@/components/Sheet";
import { habitLook } from "@/lib/habitLook";
import HabitSheet, { type HabitDraft } from "@/components/HabitSheet";
import HabitPacks from "@/components/HabitPacks";
import HabitCard from "@/components/HabitCard";
import { useToast } from "@/components/Toast";
import type { Habit } from "@/lib/types";
import { Card, EmptyState, LoadingRows, PageHeader, SubTabs } from "@/components/ui";
import { useConfirm } from "@/components/Confirm";
import Icon from "@/components/Icon";
import HabitDashboard from "@/components/habits/HabitDashboard";
import HabitWeek from "@/components/habits/HabitWeek";
import DayDot, { DayLegend, STATE_LABEL } from "@/components/habits/DayDot";
import { dayState } from "@/lib/habitStats";
import { Segmented } from "@/components/ui";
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
  const [view, setView] = useState<"today" | "week">(() => { try { return localStorage.getItem("mlp-habit-view") === "week" ? "week" : "today"; } catch { return "today"; } });

  const confirm = useConfirm();
  const selected = habits.find((h) => h.id === selectedId);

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
  // The shown month: planned days so far, done, missed (only days since the habit started count).
  const monthStats = useMemo(() => {
    if (!sel || !selected) return { pct: 0, done: 0, missed: 0 };
    let due = 0, done = 0, missed = 0;
    for (const c of calendar.cells) {
      if (!c) continue;
      const st = dayState(selected, sel.done, sel.start, c.iso, today);
      if (st === "done") done++;
      if (st === "missed") missed++;
      if (st === "done" || st === "missed" || st === "open") due++;
    }
    const counted = due - (calendar.cells.some((c) => c?.iso === today) && dayState(selected, sel.done, sel.start, today, today) === "open" ? 1 : 0);
    return { pct: counted ? Math.round((done / counted) * 100) : 0, done, missed };
  }, [sel, selected, calendar, today]);


  return (
    <>
      <PageHeader fit title={t("Habits")} action={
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
          <HabitDashboard habits={habits} info={stats} today={today} />
          <div className="mb-3">
            <Segmented label={t("View")} value={view} onChange={(v) => { setView(v); try { localStorage.setItem("mlp-habit-view", v); } catch {} }}
              options={[["today", t("Today")], ["week", t("Week")]]} />
          </div>
          {view === "week" ? (
            <HabitWeek habits={habits} info={stats} today={today} onSet={(h, d, on) => setValue(h.id, d, on ? h.target : 0)} />
          ) : (
          <ul className="stagger grid lg:grid-cols-2 gap-3 items-start">
            {habits.map((h, i) => (
              <li key={h.id}>
                <HabitCard habit={h} index={i} done={stats[h.id].done} today={today} value={valueOn(h.id, today)} current={stats[h.id].current}
                  onChange={(v) => setValue(h.id, today, v)} onEdit={() => setEditing(h)} selected={selected?.id === h.id} onSelect={() => setSelectedId(h.id)} />
              </li>
            ))}
          </ul>
          )}
        </>
      )}

      {selected && sel && (
        <Sheet open title={`${habitLook(selected, habits.indexOf(selected)).emoji} ${selected.name}`} onClose={() => setSelectedId(null)}>
          <div className="flex flex-col gap-3">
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
                const st = dayState(selected, sel.done, sel.start, c.iso, today);
                const fg = habitLook(selected, habits.indexOf(selected)).fg;
                return (
                  <button key={i} disabled={c.iso > today}
                    onClick={() => setValue(selected.id, c.iso, st === "done" ? 0 : selected.target)}
                    aria-label={`${formatLong(c.iso)}: ${t(STATE_LABEL[st])}`} aria-pressed={st === "done"}
                    className={`tap h-12 flex flex-col items-center justify-center gap-0.5 rounded-xl ${c.iso === today ? "bg-brand-soft" : ""}`}>
                    <span className={`text-[11px] font-bold leading-none ${c.iso === today ? "text-brand" : "text-muted"}`}>{c.day}</span>
                    <DayDot state={st} fg={fg} size="size-6" />
                  </button>
                );
              })}
            </div>
            <DayLegend fg={habitLook(selected, habits.indexOf(selected)).fg} />
            <p className="text-xs text-muted">{t("Tap a past day to fix a missed check-in.")}</p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {([
              [`🔥 ${sel.current}`, t("Current streak")],
              [`🏆 ${sel.longest}`, t("Best streak")],
              [String(sel.inRow), t("Days in a row")],
              [`${monthStats.pct}%`, calendar.label],
              [String(monthStats.done), t("Done days")],
              [String(monthStats.missed), t("Missed days")],
            ] as [string, string][]).map(([v, l]) => (
              <div key={l} className="rounded-2xl bg-segment px-1 py-3 text-center">
                <p className="text-xl font-extrabold tabular-nums">{v}</p>
                <p className="text-[11px] text-muted leading-tight">{l}</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted">{t("Current streak forgives one missed day; two missed days in a row end it. Days in a row counts only unbroken days.")}</p>
          <button onClick={() => archiveHabit(selected.id, selected.name)} className="tap self-start px-3 rounded-xl text-sm text-bad font-semibold min-h-12 hover:bg-bad-soft">
            {t("Remove “{x}”", { x: selected.name })}
          </button>
        </Sheet>
      )}
    </>
  );
}
