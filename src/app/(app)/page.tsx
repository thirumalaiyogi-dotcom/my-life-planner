"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useTasks } from "@/hooks/useTasks";
import { useHabits } from "@/hooks/useHabits";
import { useGoals } from "@/hooks/useGoals";
import { formatLong, greeting, isDue, missedLast, todayISO, weekdayNames } from "@/lib/dates";
import type { TimeOfDay } from "@/lib/types";
import { habitLook } from "@/lib/habitLook";
import CarryOver from "@/components/CarryOver";
import { Celebrate, HealthCards, QuickActions, UpcomingDates, WeekStrip, useTodayHealth } from "@/components/HomeCards";
import { METRICS, useTrackerGoals } from "@/lib/trackers";
import TaskRow from "@/components/TaskRow";
import Icon from "@/components/Icon";
import HabitCheck from "@/components/HabitCheck";
import { Card, EmptyState, LoadingRows, ProgressBar } from "@/components/ui";
import Onboarding from "@/components/Onboarding";
import { ReminderNudge } from "@/components/Reminders";
import { t } from "@/lib/t";

const ONBOARD_KEY = "mlp-onboarded";
function readFlag() {
  try { return localStorage.getItem(ONBOARD_KEY) === "1"; } catch { return false; }
}

function Ring({ pct }: { pct: number }) {
  const c = 2 * Math.PI * 40;
  return (
    <svg width="92" height="92" viewBox="0 0 96 96" role="img" aria-label={`${pct}%`} className="shrink-0">
      <circle cx="48" cy="48" r="40" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="10" />
      <circle cx="48" cy="48" r="40" fill="none" stroke="#fff" strokeWidth="10" strokeLinecap="round"
        strokeDasharray={`${(pct / 100) * c} ${c}`} transform="rotate(-90 48 48)" style={{ transition: "stroke-dasharray 600ms ease" }} />
      <text x="48" y="55" textAnchor="middle" fontSize="21" fontWeight="800" fill="#fff">{pct}%</text>
    </svg>
  );
}

const TIME_LABEL: Record<TimeOfDay, string> = { morning: "Morning", afternoon: "Afternoon", evening: "Evening", any: "Any time" };

/** A short line of encouragement that changes every day. */
const QUOTES = [
  "Small steps every day add up to big results.",
  "Done is better than perfect.",
  "You don't have to be great to start, but you have to start to be great.",
  "Focus on progress, not perfection.",
  "One good habit can change your whole day.",
  "Discipline is choosing what you want most over what you want now.",
  "Your future is created by what you do today.",
  "Be proud of how far you have come.",
  "Start where you are. Use what you have. Do what you can.",
  "A little progress each day is still progress.",
];
function quoteOfDay(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  const n = Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 86400000);
  return QUOTES[n % QUOTES.length];
}

export default function TodayPage() {
  const today = todayISO();
  const { tasks, loading: tLoading, update, add, remove, reload: reloadTasks } = useTasks(today);
  const [draft, setDraft] = useState("");
  const { habits: allHabits, stats, valueOn, setValue, loading: hLoading, reload: reloadHabits } = useHabits();
  const habits = allHabits.filter((h) => isDue(h.days, today));
  const notToday = allHabits.length - habits.length;
  const hour = new Date().getHours();
  const nowPart: TimeOfDay = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
  const order: TimeOfDay[] = [nowPart, ...(["morning", "afternoon", "evening"] as TimeOfDay[]).filter((x) => x !== nowPart), "any"];
  const groups = order.map((k) => [k, habits.filter((h) => (h.time_of_day ?? "any") === k)] as const).filter(([, l]) => l.length > 0);
  const { goals, loading: gLoading, reload: reloadGoals } = useGoals();
  const [onboarded, setOnboarded] = useState(readFlag);
  const [name, setName] = useState("");

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const { data: p } = await supabase.from("profiles").select("full_name").eq("id", data.user.id).maybeSingle();
      setName((p?.full_name || data.user.email?.split("@")[0] || "").split(" ")[0]);
    });
  }, []);

  const doneTasks = tasks.filter((t) => t.done).length;
  const top = tasks.filter((x) => x.starred);
  const rest = tasks.filter((x) => !x.starred);
  const doneHabits = habits.filter((h) => valueOn(h.id, today) >= h.target).length;
  const total = tasks.length + habits.length;
  const pct = total ? Math.round(((doneTasks + doneHabits) / total) * 100) : 0;
  const bestStreak = habits.reduce((m, h) => Math.max(m, stats[h.id]?.current ?? 0), 0);
  const topGoals = [...goals].sort((a, b) => ["year", "month", "week", "day"].indexOf(a.period) - ["year", "month", "week", "day"].indexOf(b.period)).slice(0, 3);
  const loading = tLoading || hLoading || gLoading;
  const showOnboarding = !loading && !onboarded && allHabits.length === 0 && goals.length === 0 && tasks.length === 0;

  function finishOnboarding() {
    try { localStorage.setItem(ONBOARD_KEY, "1"); } catch {}
    setOnboarded(true);
    reloadHabits();
    reloadGoals();
  }

  async function quickAdd(e: React.FormEvent) {
    e.preventDefault();
    const title = draft.trim();
    if (!title) return;
    setDraft("");
    await add({ title, priority: "medium", start_time: null });
  }

  const allDone = total > 0 && doneTasks + doneHabits === total;

  // Day score: tasks, planned habits and health (water + sleep) together.
  const health = useTodayHealth(today);
  const { goal: trackerGoal } = useTrackerGoals();
  const waterGoal = trackerGoal(METRICS[0]);
  const parts: [number, number][] = [];
  if (tasks.length) parts.push([doneTasks / tasks.length, 4]);
  if (habits.length) parts.push([doneHabits / habits.length, 4]);
  parts.push([Math.min(1, health.water / waterGoal) * 0.6 + (health.sleep > 0 ? 0.4 : 0), 2]);
  const score = Math.round((parts.reduce((s, [v, w]) => s + v * w, 0) / parts.reduce((s, [, w]) => s + w, 0)) * 100);
  const focusToday = tasks.reduce((s, x) => s + (x.focus_min ?? 0), 0);

  // Celebrate once when the last item of the day gets ticked.
  const [prevAll, setPrevAll] = useState<boolean | null>(null);
  const [party, setParty] = useState(false);
  if (!loading && allDone !== prevAll) {
    if (prevAll === false && allDone) setParty(true);
    setPrevAll(allDone);
  }
  const perfect = (iso: string) => {
    const due = allHabits.filter((h) => isDue(h.days, iso));
    return due.length > 0 && due.every((h) => stats[h.id]?.done.has(iso));
  };
  const section = "flex justify-between items-center mb-2.5";

  return (
    <>
      <header className="flex items-center justify-between gap-3 mb-5">
        <div className="min-w-0">
          <p className="text-sm text-muted font-medium">{formatLong(today)}</p>
          <h1 className="text-[1.65rem] leading-tight font-extrabold tracking-tight">{greeting()}{name ? `, ${name}` : ""} 👋</h1>
        </div>
        <QuickActions onAdd={() => document.getElementById("quick-task")?.focus()} />
      </header>

      <WeekStrip today={today} perfect={perfect} />
      {party && <Celebrate onDone={() => setParty(false)} />}

      {showOnboarding && <div className="mb-4"><Onboarding name={name} onDone={finishOnboarding} /></div>}

      <section className="rounded-[28px] p-5 text-white bg-gradient-to-br from-hero-a to-hero-b shadow-card flex items-center gap-5">
        <Ring pct={pct} />
        <div className="flex flex-col gap-1 min-w-0">
          <span className="text-sm text-white/85 font-medium">{t("Today's progress")}</span>
          <span className="text-xl font-extrabold leading-snug">
            {total === 0 ? t("Add a task or a habit to get started") : allDone ? t("All done! 🎉") : t("{a} of {b} done", { a: doneTasks + doneHabits, b: total })}
          </span>
          {bestStreak > 0 && <span className="text-sm font-semibold text-white/95">🔥 {t("{n}-day streak", { n: bestStreak })}</span>}
          <span className="mt-1 self-start rounded-full bg-white/20 backdrop-blur px-3 py-1 text-xs font-bold flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-[#5eead4]" aria-hidden="true" />{t("Day score")}: {score}
          </span>
        </div>
      </section>

      <UpcomingDates today={today} />

      <HealthCards water={health.water} sleep={health.sleep} setWater={health.setWater} focusMin={focusToday} waterGoal={waterGoal} />

      <p className="mt-4 px-1 text-sm text-muted italic">“{t(quoteOfDay(today))}”</p>

      {!showOnboarding && !loading && total > 0 && <ReminderNudge />}

      <form onSubmit={quickAdd} className="mt-4 flex gap-2">
        <label className="sr-only" htmlFor="quick-task">{t("New task")}</label>
        <input id="quick-task" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={200} placeholder={t("Add a task for today…")}
          className="flex-1 min-w-0 h-14 rounded-2xl bg-surface shadow-card border border-line px-4 text-base outline-none focus:border-brand" />
        <button aria-label={t("Add")} disabled={!draft.trim()} className="tap size-14 rounded-2xl bg-brand text-white grid place-items-center shrink-0 disabled:opacity-50">
          <Icon name="plus" size={26} />
        </button>
      </form>

      <CarryOver today={today} onMoved={reloadTasks} />

      {!loading && tasks.length > 0 && (
        <section className="mt-6">
          <h2 className="text-lg font-bold mb-2.5">⭐ {t("Today's top 3")}</h2>
          <Card className="py-1.5">
            {top.length === 0 ? (
              <p className="text-sm text-muted py-3">{t("Tap ☆ on up to 3 tasks that matter most today. Do the hardest one first.")}</p>
            ) : (
              <ul>
                {top.map((task) => (
                  <TaskRow key={task.id} task={task} onToggle={() => update(task.id, { done: !task.done })}
                    onEdit={(patch) => update(task.id, patch)} onDelete={() => remove(task.id)} />
                ))}
              </ul>
            )}
          </Card>
        </section>
      )}

      {loading ? <div className="mt-6"><LoadingRows rows={4} /></div> : (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6 items-start [&>section]:min-w-0">
          <section>
            <div className={section}>
              <h2 className="text-lg font-bold">{t("Habits")} <span className="text-muted font-semibold text-base">{doneHabits}/{habits.length}</span></h2>
              <Link href="/habits" className="text-sm font-semibold text-brand min-h-10 grid place-items-center">{allHabits.length ? t("Manage") : t("+ New habit")}</Link>
            </div>
            <Card className="py-1.5">
              {habits.length === 0 && notToday > 0 ? (
                <EmptyState emoji="😌" title={t("No habits planned for today.")} text={t("{n} habits are set for other days.", { n: notToday })} />
              ) : habits.length === 0 ? (
                <EmptyState emoji="🌱" title={t("No habits yet.")} text={t("Start with one small habit, like drinking water.")}
                  action={<Link href="/habits" className="tap mt-1 h-11 px-4 rounded-xl bg-brand-soft text-brand font-bold grid place-items-center">{t("Create one")}</Link>} />
              ) : (
                <div>
                  {groups.map(([key, list]) => (
                    <div key={key}>
                      {groups.length > 1 && (
                        <p className={`text-xs font-bold uppercase tracking-wide pt-3 pb-1 ${key === nowPart ? "text-brand" : "text-faint"}`}>
                          {t(TIME_LABEL[key])}{key === nowPart ? ` · ${t("now")}` : ""}
                        </p>
                      )}
                      <ul>
                        {list.map((h) => {
                          const done = valueOn(h.id, today) >= h.target;
                          const st = stats[h.id];
                          const streak = st?.current ?? 0;
                          const slip = st && missedLast(st.done, today, h.days);
                          return (
                            <li key={h.id} className="flex items-center gap-3 min-h-16 py-2 border-b border-line last:border-b-0">
                              <span className="size-11 shrink-0 rounded-2xl grid place-items-center text-xl" style={{ background: habitLook(h, allHabits.indexOf(h)).bg }} aria-hidden="true">{habitLook(h, allHabits.indexOf(h)).emoji}</span>
                              <span className="flex-1 min-w-0">
                                <span className={`block font-bold truncate ${done ? "text-faint line-through" : ""}`}>{h.name}</span>
                                {h.cue && <span className="block text-xs text-brand font-semibold truncate">↪ {t("after {x}", { x: h.cue })}</span>}
                                {slip && !done ? <span className="block text-xs font-semibold text-warn">{t("Missed last time. Don't miss twice!")}</span>
                                  : <span className="block text-xs text-muted">{streak > 0 ? `🔥 ${t("{n}-day streak", { n: streak })}` : h.days?.length ? h.days.map((d) => weekdayNames()[d]).join(" · ") : t("Daily habit")}</span>}
                              </span>
                              <HabitCheck habit={h} value={valueOn(h.id, today)} onChange={(v) => setValue(h.id, today, v)} />
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </section>

          <section>
            <div className={section}>
              <h2 className="text-lg font-bold">{t("Tasks")} <span className="text-muted font-semibold text-base">{doneTasks}/{tasks.length}</span></h2>
              <Link href="/planner" className="text-sm font-semibold text-brand min-h-10 grid place-items-center">{t("Plan")}</Link>
            </div>
            <Card className="py-1.5">
              {tasks.length === 0 ? (
                <EmptyState emoji="📝" title={t("No tasks yet.")} text={t("Type a task in the box above and tap +.")} />
              ) : rest.length === 0 ? (
                <p className="text-sm text-muted py-3">{t("All your tasks are in the top 3.")}</p>
              ) : (
                <ul>
                  {rest.map((task) => (
                    <TaskRow key={task.id} task={task} onToggle={() => update(task.id, { done: !task.done })}
                      onEdit={(patch) => update(task.id, patch)} onDelete={() => remove(task.id)} />
                  ))}
                </ul>
              )}
            </Card>
          </section>

          {topGoals.length > 0 && (
            <section className="lg:col-span-2">
              <div className={section}>
                <h2 className="text-lg font-bold">{t("Goals")}</h2>
                <Link href="/goals" className="text-sm font-semibold text-brand min-h-10 grid place-items-center">{t("All goals")}</Link>
              </div>
              <Card className="flex flex-col gap-4">
                {topGoals.map((g) => (
                  <div key={g.id} className="flex flex-col gap-1.5">
                    <div className="flex justify-between text-sm gap-2">
                      <span className="font-semibold min-w-0 break-words">{g.title}</span>
                      <span className={`shrink-0 font-bold ${g.progress >= 100 ? "text-good" : "text-muted"}`}>{g.progress}%</span>
                    </div>
                    <ProgressBar value={g.progress} label={g.title} color={g.progress >= 100 ? "bg-good" : "bg-brand"} />
                  </div>
                ))}
              </Card>
            </section>
          )}
        </div>
      )}
    </>
  );
}
