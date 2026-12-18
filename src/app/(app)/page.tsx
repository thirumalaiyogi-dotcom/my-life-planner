"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useTasks } from "@/hooks/useTasks";
import { useHabits } from "@/hooks/useHabits";
import { useGoals } from "@/hooks/useGoals";
import { formatLong, greeting, isDue, todayISO } from "@/lib/dates";
import type { Habit } from "@/lib/types";
import CountSheet from "@/components/CountSheet";
import { habitLook } from "@/lib/habitLook";
import { Celebrate, NextEvent, WeekStrip, useTodayHealth, WATER_GOAL } from "@/components/HomeCards";
import { Avatar } from "@/components/art/Art";
import TaskRow from "@/components/TaskRow";
import Icon from "@/components/Icon";
import Tour from "@/components/Tour";
import GrowPlant from "@/components/GrowPlant";
import RolePrompt from "@/components/RolePicker";
import ReviewCard from "@/components/ReviewCard";
import { useFlag } from "@/lib/pref";
import HelpButton from "@/components/HelpButton";
import QuickAdd from "@/components/QuickAdd";
import OverdueNudge from "@/components/OverdueNudge";
import { Card, SectionTitle } from "@/components/ui";
import Onboarding from "@/components/Onboarding";
import { ReminderNudge } from "@/components/Reminders";
import { t } from "@/lib/t";

const ONBOARD_KEY = "mlp-onboarded";
function readFlag() {
  try { return localStorage.getItem(ONBOARD_KEY) === "1"; } catch { return false; }
}

/** Today's score as a chunky ring with black outlines (green fill on a white track). */
function Ring({ pct }: { pct: number }) {
  const c = 2 * Math.PI * 40;
  return (
    <svg viewBox="0 0 104 104" role="img" aria-label={t("{n}% done today", { n: pct })} className="shrink-0 size-[60px] min-[380px]:size-[72px]">
      <circle cx="52" cy="52" r="47" fill="var(--field)" stroke="#111" strokeWidth="3" />
      <circle cx="52" cy="52" r="40" fill="none" stroke="var(--line)" strokeWidth="11" />
      <circle cx="52" cy="52" r="40" fill="none" stroke="#3dbb3a" strokeWidth="11" strokeLinecap="round"
        strokeDasharray={`${(pct / 100) * c} ${c}`} transform="rotate(-90 52 52)" style={{ transition: "stroke-dasharray 700ms cubic-bezier(0.32,0.72,0,1)" }} />
      <circle cx="52" cy="52" r="33" fill="var(--surface)" stroke="#111" strokeWidth="3" />
      <text x="52" y="60" textAnchor="middle" fontSize="22" fontFamily="var(--font-archivo), sans-serif" fill="var(--ink)">{pct}%</text>
    </svg>
  );
}


export default function TodayPage() {
  const today = todayISO();
  const { tasks, loading: tLoading, update, remove, reload: reloadTasks } = useTasks(today);
  const { habits: allHabits, stats, valueOn, setValue, loading: hLoading, reload: reloadHabits } = useHabits();
  const habits = allHabits.filter((h) => isDue(h.days, today));
  const notToday = allHabits.length - habits.length;
  const { goals, loading: gLoading, reload: reloadGoals } = useGoals();
  const [onboarded, setOnboarded] = useState(readFlag);
  const [name, setName] = useState("");
  const [counting, setCounting] = useState<Habit | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const { data: p } = await supabase.from("profiles").select("full_name").eq("id", data.user.id).maybeSingle();
      setName((p?.full_name || data.user.email?.split("@")[0] || "").split(" ")[0]);
    });
  }, []);

  const doneTasks = tasks.filter((t) => t.done).length;
  const { water, sleep } = useTodayHealth(today);
  const focusMin = tasks.reduce((m, x) => m + (x.focus_min ?? 0), 0);
  const plantOn = useFlag("mlp-plant", true);
  // Important (starred) tasks first, finished ones last.
  const ordered = [...tasks].sort((x, y) => Number(x.done) - Number(y.done) || Number(!!y.starred) - Number(!!x.starred));
  // Top 3: starred first, then the rest; unfinished before finished.
  const top3 = ordered.slice(0, 3);
  const doneHabits = habits.filter((h) => valueOn(h.id, today) >= h.target).length;
  const total = tasks.length + habits.length;
  const pct = total ? Math.round(((doneTasks + doneHabits) / total) * 100) : 0;
  const bestStreak = habits.reduce((m, h) => Math.max(m, stats[h.id]?.current ?? 0), 0);
  const loading = tLoading || hLoading || gLoading;
  const showOnboarding = !loading && !onboarded && allHabits.length === 0 && goals.length === 0 && tasks.length === 0;

  function finishOnboarding() {
    try { localStorage.setItem(ONBOARD_KEY, "1"); } catch {}
    setOnboarded(true);
    reloadHabits();
    reloadGoals();
  }

  const allDone = total > 0 && doneTasks + doneHabits === total;

  // Celebrate once when the last item of the day gets ticked.
  const [prevAll, setPrevAll] = useState<boolean | null>(null);
  const [party, setParty] = useState(false);
  if (!loading && allDone !== prevAll) {
    if (prevAll === false && allDone) setParty(true);
    setPrevAll(allDone);
  }
  const more = "tap text-[15px] font-semibold text-brand min-h-12 px-3 -mr-3 rounded-xl grid place-items-center hover:bg-brand-soft";

  return (
    <>
      <header className="mb-3 flex items-center gap-2.5">
        <Link href="/profile" aria-label={t("Profile")} className="tap shrink-0 rounded-full shadow-card"><Avatar size={56} ring={false} /></Link>
        <div className="min-w-0 flex-1">
          <h1 className="text-[1.15rem] min-[380px]:text-[1.25rem] leading-tight font-bold break-words">{greeting()}{name ? `, ${name}` : ""}</h1>
          <p className="text-[13px] font-semibold text-muted flex items-center gap-1"><span aria-hidden="true">📅</span>{formatLong(today)}</p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {bestStreak > 0 && <span className="hidden min-[350px]:flex items-center gap-1 rounded-full bg-[#8fd3ff] text-[#111] shadow-card px-2.5 py-1 text-sm font-bold whitespace-nowrap" title={t("{n}-day streak", { n: bestStreak })}>🔥 {bestStreak}</span>}
          <HelpButton /><QuickAdd onTaskAdded={reloadTasks} onHabitAdded={reloadHabits} />
        </div>
      </header>

      <WeekStrip today={today} perfect={(d) => { const due = allHabits.filter((h) => isDue(h.days, d)); return due.length > 0 && due.every((h) => valueOn(h.id, d) >= h.target); }} />

      {counting && <CountSheet title={counting.name} value={valueOn(counting.id, today)} target={counting.target} unit={counting.unit}
        onSave={(v) => setValue(counting.id, today, v)} onClose={() => setCounting(null)} />}
      {party && <Celebrate onDone={() => setParty(false)} />}
      <Tour ready={!loading && !showOnboarding} />
      {showOnboarding && <div className="mb-4"><Onboarding name={name} onDone={finishOnboarding} /></div>}

      {/* Score and Top 3 side by side. */}
      <div className="grid grid-cols-2 gap-3 items-stretch">
        <Card className="!p-3 flex flex-col gap-1.5 min-w-0" tour="ring">
          <span className="text-[15px] font-bold font-display leading-tight">{t("Today's score")}</span>
          <div className="flex flex-wrap items-center gap-2">
            <Ring pct={pct} />
            <span className="font-bold leading-snug text-sm min-w-0 flex-1 basis-[6.5rem] break-words">
              {total === 0 ? t("Tap + Add to plan your day") : allDone ? t("All done! Great job") : t("{a} of {b} done", { a: doneTasks + doneHabits, b: total })}
            </span>
          </div>
          <Link href="/reports" className="tap mt-auto self-start h-9 px-3 rounded-full bg-brand text-[12.5px] font-bold whitespace-nowrap grid place-items-center">{t("See report")} →</Link>
        </Card>
        <Card className="!p-3 flex flex-col min-w-0">
          <span className="font-bold font-display text-[15px] leading-tight flex items-center gap-1.5"><span aria-hidden="true">⭐</span>{t("Top 3 today")}</span>
          {top3.length === 0 ? (
            <button type="button" onClick={() => window.dispatchEvent(new Event("mlp-quickadd"))} className="tap mt-2 flex-1 rounded-2xl border-2 border-dashed border-[var(--muted)] text-[13px] leading-snug font-semibold text-muted px-1.5 py-3 break-words min-w-0">{t("Tap + Add to add anything you need to do today.")}</button>
          ) : (
            <ul className="mt-1.5 flex flex-col">
              {top3.map((task) => (
                <li key={task.id} className={`flex items-center gap-2 py-1 min-h-10 ${task.done ? "bg-good-soft -mx-1.5 px-1.5 rounded-lg" : ""}`}>
                  <button type="button" onClick={() => update(task.id, { done: !task.done })} aria-pressed={task.done}
                    aria-label={t(task.done ? "Mark {x} not done" : "Mark {x} done", { x: task.title })}
                    className={`tap size-6 shrink-0 rounded-md ring-2 grid place-items-center ${task.done ? "bg-good text-white ring-[#111]" : task.priority === "high" ? "ring-bad bg-[var(--field)]" : "ring-[#111] bg-[var(--field)]"}`}>
                    {task.done && <Icon name="check" size={16} stroke={3.2} />}
                  </button>
                  <span className={`flex-1 min-w-0 text-[13px] font-semibold leading-tight line-clamp-2 ${task.done ? "text-muted" : ""}`}>{task.title}</span>
                  {task.priority === "high" && !task.done ? <span aria-label={t("high")} className="text-bad text-sm">⚑</span>
                    : task.start_time ? <span className="text-[11px] font-semibold text-muted tabular-nums">{task.start_time.slice(0, 5)}</span> : null}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <div className="mt-3"><NextEvent today={today} /></div>
      {!showOnboarding && !loading && <RolePrompt />}
      {!showOnboarding && <ReviewCard />}
      {!showOnboarding && !loading && total > 0 && <ReminderNudge />}
      {!showOnboarding && !loading && <OverdueNudge today={today} className="mt-3" />}

      {/* Daily habits as a row of tiles: tap to tick (or +1 for counted habits). */}
      <Card className="mt-3 !px-3 !pt-3 !pb-3">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <h2 className="font-bold text-base flex items-center gap-1.5"><span aria-hidden="true">🎯</span>{t("Daily habits")}
            {habits.length > 0 && <span className="text-muted font-semibold text-sm tabular-nums">{doneHabits}/{habits.length}</span>}</h2>
          <Link href="/habits" className="tap text-sm font-bold min-h-11 px-2 -mr-2 grid place-items-center">{allHabits.length ? t("See all") : t("+ New habit")} →</Link>
        </div>
        {loading ? <div className="skel h-24" /> : habits.length === 0 ? (
          <p className="text-sm font-semibold text-muted">{notToday > 0 ? t("{n} habits are set for other days.", { n: notToday }) : t("Start with one small habit, like drinking water.")}</p>
        ) : (
          <ul className="flex gap-2.5 overflow-x-auto no-scrollbar -mx-1 px-1 pt-0.5 pb-2">
            {habits.map((h) => {
              const v = valueOn(h.id, today);
              const done = v >= h.target;
              const look = habitLook(h, allHabits.indexOf(h));
              const frac = Math.min(1, v / Math.max(1, h.target));
              const c = 2 * Math.PI * 24;
              return (
                <li key={h.id} className="shrink-0">
                  <button type="button" onClick={() => { if (h.target <= 1) setValue(h.id, today, done ? 0 : 1); else if (done) setCounting(h); else setValue(h.id, today, v + 1); }}
                    aria-label={h.target > 1 ? t("Enter count for {x}", { x: h.name }) + ` ${v}/${h.target}` : t(done ? "Mark {x} not done" : "Mark {x} done", { x: h.name })}
                    className="tap w-[68px] rounded-2xl bg-[var(--field)] shadow-card px-1 pt-1.5 pb-1 flex flex-col items-center gap-0.5">
                    <span className="relative size-12 grid place-items-center">
                      <svg viewBox="0 0 56 56" className="absolute inset-0" aria-hidden="true">
                        <circle cx="28" cy="28" r="24" fill={look.bg} />
                        {(done || frac > 0) && <circle cx="28" cy="28" r="24" fill="none" stroke={done ? "#3dbb3a" : look.fg} strokeWidth="4.5" strokeLinecap="round"
                          strokeDasharray={`${(done ? 1 : frac) * c} ${c}`} transform="rotate(90 28 28)" />}
                      </svg>
                      <span className="relative text-xl" aria-hidden="true">{look.emoji}</span>
                      {done && <span className="absolute -top-1 -right-1 size-5 rounded-full bg-good text-white ring-2 ring-[#111] grid place-items-center"><Icon name="check" size={12} stroke={3.5} /></span>}
                    </span>
                    <span className="text-[13px] font-bold tabular-nums">{h.target > 1 ? `${v}/${h.target}` : done ? t("Done") : "—"}</span>
                    <span className="text-[10.5px] font-semibold text-muted truncate max-w-full">{h.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {/* Four coloured shortcut cards. */}
      <div className="grid grid-cols-2 gap-3 mt-3">
        {([
          ["/track", "#8fd3ff", "💧", t("Water"), `${water}/${WATER_GOAL} ${t("glasses")}`],
          ["/track", "#c9b8ff", "🛏️", t("Sleep"), sleep ? `${sleep}h` : t("Tap to log")],
          ["/planner", "#9be27a", "🎯", t("Focus"), `${focusMin} ${t("min")}`],
          ["#plant", "#ff8a7a", "🌱", t("My plant"), t("Every habit waters it")],
        ] as const).map(([href, bg, emoji, title, sub]) => (
          <Link key={title} href={href} className="tap rounded-2xl shadow-card px-2.5 py-2.5 min-h-16 flex items-center gap-2 text-[#111]" style={{ background: bg }}>
            <span className="text-2xl leading-none shrink-0" aria-hidden="true">{emoji}</span>
            <span className="flex-1 min-w-0">
              <span className="block text-[14px] font-bold font-display leading-tight">{title}</span>
              <span className="block text-[11.5px] font-semibold leading-tight mt-0.5">{sub}</span>
            </span>
            <span className="size-6 shrink-0 rounded-full bg-[#111] text-white grid place-items-center" aria-hidden="true"><Icon name="chevron" size={14} stroke={3} /></span>
          </Link>
        ))}
      </div>

      {/* Quick add bar (opens the same add sheet as the + button). */}
      <button type="button" onClick={() => window.dispatchEvent(new Event("mlp-quickadd"))}
        className="tap mt-3.5 w-[calc(100%-5rem)] min-h-13 rounded-full bg-[var(--field)] shadow-card px-4 flex items-center gap-3 text-left md:hidden">
        <Icon name="plus" size={24} stroke={2.8} />
        <span className="font-semibold text-muted truncate">{t("Tomorrow 5 pm tuition…")}</span>
      </button>

      {!showOnboarding && plantOn && <div id="plant" className="mt-6 scroll-mt-6"><GrowPlant todayDone={doneTasks + doneHabits} /></div>}

      {!loading && tasks.length > 3 && (
        <section className="mt-6" data-tour="list">
          <SectionTitle icon="check" title={t("Today's tasks")} count={`${doneTasks}/${tasks.length}`}
            action={<Link href="/planner" className={more}>{t("See all")}</Link>} />
          <Card className="py-1.5">
            <ul>
              {ordered.map((task) => (
                <TaskRow key={task.id} task={task} onToggle={() => update(task.id, { done: !task.done })}
                  onEdit={(patch) => update(task.id, patch)} onDelete={() => remove(task.id)} />
              ))}
            </ul>
          </Card>
        </section>
      )}

      {/* Room at the bottom so the floating "+ Add" button never covers the last row. */}
      <div className="h-24 md:hidden" aria-hidden="true" />
    </>
  );
}
