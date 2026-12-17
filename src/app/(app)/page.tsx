"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useTasks } from "@/hooks/useTasks";
import { useHabits } from "@/hooks/useHabits";
import { useGoals } from "@/hooks/useGoals";
import { formatLong, greeting, isDue, missedLast, todayISO, weekdayNames } from "@/lib/dates";
import type { Habit, TimeOfDay } from "@/lib/types";
import CountSheet from "@/components/CountSheet";
import { habitLook } from "@/lib/habitLook";
import { Celebrate, NextEvent, WeekStrip } from "@/components/HomeCards";
import { AvatarFace } from "@/components/art/Doodles";
import TaskRow from "@/components/TaskRow";
import Icon from "@/components/Icon";
import HabitCheck from "@/components/HabitCheck";
import Tour from "@/components/Tour";
import GrowPlant from "@/components/GrowPlant";
import RolePrompt from "@/components/RolePicker";
import ReviewCard from "@/components/ReviewCard";
import { useFlag } from "@/lib/pref";
import HelpButton from "@/components/HelpButton";
import QuickAdd from "@/components/QuickAdd";
import OverdueNudge from "@/components/OverdueNudge";
import { Card, EmptyState, LoadingRows, SectionTitle } from "@/components/ui";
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
    <svg viewBox="0 0 104 104" role="img" aria-label={t("{n}% done today", { n: pct })} className="shrink-0 size-24 min-[360px]:size-[108px]">
      <circle cx="52" cy="52" r="47" fill="var(--field)" stroke="#111" strokeWidth="3" />
      <circle cx="52" cy="52" r="40" fill="none" stroke="var(--line)" strokeWidth="11" />
      <circle cx="52" cy="52" r="40" fill="none" stroke="#3dbb3a" strokeWidth="11" strokeLinecap="round"
        strokeDasharray={`${(pct / 100) * c} ${c}`} transform="rotate(-90 52 52)" style={{ transition: "stroke-dasharray 700ms cubic-bezier(0.32,0.72,0,1)" }} />
      <circle cx="52" cy="52" r="33" fill="var(--surface)" stroke="#111" strokeWidth="3" />
      <text x="52" y="60" textAnchor="middle" fontSize="22" fontFamily="var(--font-archivo), sans-serif" fill="var(--ink)">{pct}%</text>
    </svg>
  );
}

const TIME_LABEL: Record<TimeOfDay, string> = { morning: "Morning", afternoon: "Afternoon", evening: "Evening", any: "Any time" };

export default function TodayPage() {
  const today = todayISO();
  const { tasks, loading: tLoading, update, remove, reload: reloadTasks } = useTasks(today);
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
  const plantOn = useFlag("mlp-plant", true);
  // Important (starred) tasks first, finished ones last.
  const ordered = [...tasks].sort((x, y) => Number(x.done) - Number(y.done) || Number(!!y.starred) - Number(!!x.starred));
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
      <header className="mb-4 flex items-center gap-3">
        <Link href="/profile" aria-label={t("Profile")} className="tap shrink-0 rounded-full shadow-card"><AvatarFace size={54} /></Link>
        <div className="min-w-0 flex-1">
          <h1 className="text-[1.45rem] min-[380px]:text-[1.6rem] leading-tight font-bold break-words">{greeting()}{name ? `, ${name}` : ""}</h1>
          <p className="text-sm font-semibold text-muted">{formatLong(today)}</p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {bestStreak > 0 && <span className="hidden min-[400px]:flex items-center gap-1 rounded-full bg-[#8fd3ff] text-[#111] shadow-card px-2.5 py-1 text-sm font-bold" title={t("{n}-day streak", { n: bestStreak })}>🔥 {bestStreak}</span>}
          <HelpButton /><QuickAdd onTaskAdded={reloadTasks} onHabitAdded={reloadHabits} />
        </div>
      </header>

      <WeekStrip today={today} perfect={(d) => { const due = allHabits.filter((h) => isDue(h.days, d)); return due.length > 0 && due.every((h) => valueOn(h.id, d) >= h.target); }} />

      {counting && <CountSheet title={counting.name} value={valueOn(counting.id, today)} target={counting.target} unit={counting.unit}
        onSave={(v) => setValue(counting.id, today, v)} onClose={() => setCounting(null)} />}
      {party && <Celebrate onDone={() => setParty(false)} />}
      <Tour ready={!loading && !showOnboarding} />
      {showOnboarding && <div className="mb-4"><Onboarding name={name} onDone={finishOnboarding} /></div>}

      <div className="grid gap-3 lg:grid-cols-[1.2fr_1fr]">
        <Card className="flex flex-wrap items-center gap-4 min-[360px]:gap-5 !p-5" tour="ring">
          <Ring pct={pct} />
          <div className="flex flex-col gap-1 min-w-0 flex-1 basis-[9rem]">
            <span className="text-lg font-bold font-display leading-tight">{t("Today's score")}</span>
            <span className="text-base font-semibold leading-snug">
              {total === 0 ? t("Tap + Add to plan your day") : allDone ? t("All done! Great job") : t("{a} of {b} done", { a: doneTasks + doneHabits, b: total })}
            </span>
            {bestStreak > 0 && (
              <span className="text-sm font-semibold text-muted flex items-center gap-1.5">
                <Icon name="flame" size={16} fill stroke={1.5} className="text-streak" />{t("{n}-day streak", { n: bestStreak })}
              </span>
            )}
            <Link href="/reports" className="tap self-start mt-1 h-10 px-4 rounded-full bg-brand text-sm font-bold grid place-items-center">{t("See report")} →</Link>
          </div>
        </Card>
        <NextEvent today={today} />
      </div>
      {!showOnboarding && !loading && <RolePrompt />}
      {!showOnboarding && <ReviewCard />}
      {!showOnboarding && plantOn && <div className="mt-3"><GrowPlant todayDone={doneTasks + doneHabits} /></div>}

      {!showOnboarding && !loading && total > 0 && <ReminderNudge />}
      {!showOnboarding && !loading && <OverdueNudge today={today} className="mt-3" />}

      {loading ? <div className="mt-6"><LoadingRows rows={4} /></div> : (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6 items-start [&>section]:min-w-0">
          <section data-tour="list">
            <SectionTitle icon="check" title={t("Today's tasks")} count={tasks.length ? `${doneTasks}/${tasks.length}` : undefined}
              action={<Link href="/planner" className={more}>{t("See all")}</Link>} />
            <Card className="py-1.5">
              {tasks.length === 0 ? (
                <EmptyState icon="check" title={t("No tasks for today")} text={t("Tap + Add to add anything you need to do today.")} />
              ) : (
                <ul>
                  {ordered.map((task) => (
                    <TaskRow key={task.id} task={task} onToggle={() => update(task.id, { done: !task.done })}
                      onEdit={(patch) => update(task.id, patch)} onDelete={() => remove(task.id)} />
                  ))}
                </ul>
              )}
            </Card>
          </section>

          <section>
            <SectionTitle icon="habits" title={t("Daily habits")} count={habits.length ? `${doneHabits}/${habits.length}` : undefined}
              action={<Link href="/habits" className={more}>{allHabits.length ? t("See all") : t("+ New habit")}</Link>} />
            <Card className="py-1.5">
              {habits.length === 0 && notToday > 0 ? (
                <EmptyState icon="moon" title={t("No habits planned for today.")} text={t("{n} habits are set for other days.", { n: notToday })} />
              ) : habits.length === 0 ? (
                <EmptyState icon="leaf" title={t("No habits yet.")} text={t("Start with one small habit, like drinking water.")}
                  action={<Link href="/habits" className="tap mt-1 h-12 px-5 rounded-xl bg-brand-soft text-brand font-bold grid place-items-center">{t("Create one")}</Link>} />
              ) : (
                <div>
                  {groups.map(([key, list]) => (
                    <div key={key}>
                      {groups.length > 1 && (
                        <p className={`text-[11px] font-bold uppercase tracking-wider pt-3 pb-0.5 ${key === nowPart ? "text-ink" : "text-muted"}`}>
                          {t(TIME_LABEL[key])}{key === nowPart ? ` · ${t("now")}` : ""}
                        </p>
                      )}
                      <ul>
                        {list.map((h) => {
                          const done = valueOn(h.id, today) >= h.target;
                          const st = stats[h.id];
                          const streak = st?.current ?? 0;
                          const slip = st && missedLast(st.done, today, h.days);
                          const look = habitLook(h, allHabits.indexOf(h));
                          return (
                            <li key={h.id} className="item-in flex items-center gap-3 min-h-16 py-2 border-b border-line last:border-b-0">
                              <span className={`size-11 shrink-0 rounded-xl ring-2 ring-[#111] grid place-items-center text-lg transition-opacity ${done ? "opacity-60" : ""}`} style={{ background: look.bg }} aria-hidden="true">{look.emoji}</span>
                              <span className="flex-1 min-w-0">
                                <span className={`block text-[15px] font-semibold leading-snug break-words line-clamp-2 transition-colors ${done ? "text-muted" : "text-ink"}`}>{h.name}</span>
                                <span className="flex flex-wrap items-center gap-x-3 text-xs text-muted mt-0.5 empty:hidden">
                                  {h.target > 1 && (
                                    <button type="button" onClick={() => setCounting(h)} aria-label={t("Enter count for {x}", { x: h.name })}
                                      className={`tap -my-3 py-3 -mx-1 px-1 rounded-lg font-bold tabular-nums ${done ? "text-good" : "text-brand"}`}>{valueOn(h.id, today)}/{h.target}{h.unit ? ` ${h.unit}` : ""}</button>
                                  )}
                                  {slip && !done ? <span className="font-semibold text-warn">{t("Don't miss twice")}</span>
                                    : streak > 0 ? <span>🔥 {t("{n}-day streak", { n: streak })}</span>
                                    : h.days?.length ? <span>{h.days.map((d) => weekdayNames()[d]).join(" · ")}</span> : null}
                                </span>
                                {h.cue && <span className="block text-xs text-muted truncate mt-0.5">↪ {t("after {x}", { x: h.cue })}</span>}
                              </span>
                              <HabitCheck habit={h} value={valueOn(h.id, today)} onChange={(v) => setValue(h.id, today, v)} onOpenCount={() => setCounting(h)} />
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
        </div>
      )}

      {/* Room at the bottom so the floating "+ Add" button never covers the last row. */}
      <div className="h-24 md:hidden" aria-hidden="true" />
    </>
  );
}
