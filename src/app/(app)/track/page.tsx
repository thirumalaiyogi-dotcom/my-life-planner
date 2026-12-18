"use client";

import { useState } from "react";
import { addDays, formatLong, todayISO } from "@/lib/dates";
import { Card, DayStepper, PageHeader, SectionTitle, SubTabs, HABIT_TABS } from "@/components/ui";
import Icon from "@/components/Icon";
import { useDailyLog } from "@/hooks/useDailyLog";
import { METRICS, useTrackerGoals, type Metric } from "@/lib/trackers";
import { LogSheet, RingTile } from "@/components/track/Rings";
import { Art } from "@/components/art/Art";
import dynamic from "next/dynamic";

const TrendChart = dynamic(() => import("@/components/track/TrendChart"), { ssr: false });
import ProGate from "@/components/ProGate";
import Achievements from "@/components/track/Achievements";
import { SaveStatus } from "@/components/track/fields";
import { t } from "@/lib/t";

const HEALTH = { water_glasses: 0, steps: 0, workout_min: 0, workout_type: "", sleep_hours: 0, meditation_min: 0, healthy_meals: 0, food_note: "" };
const GROWTH = { reading_pages: 0, book_title: "", learning_min: 0, learning_topic: "", skill_min: 0, skill_name: "", gratitude: "", reflection: "" };

/** Health & growth: rings you tap to log, one-line gratitude, and trend charts. */
export default function HealthPage() {
  const [date, setDate] = useState(todayISO);
  const isToday = date === todayISO();
  const health = useDailyLog("health_logs", date, HEALTH);
  const growth = useDailyLog("growth_logs", date, GROWTH);
  const { goal, setGoal } = useTrackerGoals();
  const [open, setOpen] = useState<Metric | null>(null);
  const [version, setVersion] = useState(0);
  const [reflect, setReflect] = useState(false);

  const log = (m: Metric) => (m.table === "health_logs" ? health : growth);
  const value = (m: Metric) => Number((log(m).row as Record<string, unknown>)[m.field]) || 0;
  const noteOf = (m: Metric) => (m.note ? String((log(m).row as Record<string, unknown>)[m.note.field] ?? "") : "");
  async function save(m: Metric, patch: Record<string, unknown>) {
    await (log(m).change as (p: Record<string, unknown>) => Promise<void>)(patch);
    setVersion((v) => v + 1);
  }

  const status = health.status === "saving" || growth.status === "saving" ? "saving" : health.status === "error" || growth.status === "error" ? "error" : health.status === "saved" || growth.status === "saved" ? "saved" : "idle";
  const metrics = (table: Metric["table"]) => METRICS.filter((m) => m.table === table);
  const doneCount = METRICS.filter((m) => value(m) >= goal(m)).length;
  const gratitude = String(growth.row.gratitude ?? "");
  const reflection = String(growth.row.reflection ?? "");

  return (
    <>
      <PageHeader avatar title={t("Habits")} />
      <SubTabs label={t("Habits")} current="/track" items={HABIT_TABS()} />
      <div className="mb-3">
        <DayStepper label={isToday ? t("Today") : formatLong(date)} onPrev={() => setDate((d) => addDays(d, -1))} onNext={() => setDate((d) => addDays(d, 1))} nextDisabled={isToday}
          sub={!isToday && <button onClick={() => setDate(todayISO())} className="text-xs text-brand font-semibold">{t("Back to today")}</button>} />
      </div>

      <Card className="mb-4 !py-3 flex items-center gap-3 overflow-hidden">
        <Art name="meena-water" width={84} className="h-auto w-20 -mb-4 self-end shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="font-display font-bold text-lg leading-tight">{t("{a} of {b} goals reached", { a: doneCount, b: METRICS.length })}</p>
          <p className="text-sm text-muted">{t("Small steps every day.")}</p>
        </div>
        <SaveStatus status={status} />
      </Card>

      {(["health_logs", "growth_logs"] as const).map((table) => (
        <section key={table} className="mb-5">
          <SectionTitle icon={table === "health_logs" ? "pulse" : "leaf"} title={table === "health_logs" ? t("Health") : t("Growth")} />
          <div className="stagger grid grid-cols-2 lg:grid-cols-3 gap-3">
            {metrics(table).map((m) => (
              <RingTile key={m.key} m={m} value={value(m)} goal={goal(m)} onOpen={() => setOpen(m)} />
            ))}
          </div>
        </section>
      ))}

      <Card className="mb-5 flex flex-col gap-2">
        <label htmlFor="gratitude" className="card-title"><span className="size-7 rounded-lg bg-mustard text-[#111] ring-2 ring-[color:var(--outline)] grid place-items-center"><Icon name="hands" size={16} stroke={2.2} /></span>{t("Gratitude journal")}</label>
        <textarea id="gratitude" rows={2} defaultValue={gratitude} key={`g-${date}-${growth.loading}`} placeholder={t("3 things I'm grateful for today…")}
          onBlur={(e) => { if (e.target.value !== gratitude) growth.change({ gratitude: e.target.value }).then(() => setVersion((v) => v + 1)); }}
          className="w-full rounded-2xl p-3 resize-y" />
        {reflect || reflection ? (
          <>
            <label htmlFor="reflection" className="card-title mt-2"><span className="size-7 rounded-lg bg-mustard text-[#111] ring-2 ring-[color:var(--outline)] grid place-items-center"><Icon name="pen" size={16} stroke={2.2} /></span>{t("Daily reflection")}</label>
            <textarea id="reflection" rows={2} defaultValue={reflection} key={`r-${date}-${growth.loading}`} placeholder={t("What went well? What can I improve tomorrow?")}
              onBlur={(e) => e.target.value !== reflection && growth.change({ reflection: e.target.value })}
              className="w-full rounded-2xl p-3 resize-y" />
          </>
        ) : (
          <button onClick={() => setReflect(true)} className="self-start text-sm text-brand font-semibold min-h-12">+ {t("Daily reflection")}</button>
        )}
      </Card>

      <ProGate what={t("Badges & grades")} from="badges" compact><Achievements goal={goal} version={version} /></ProGate>

      <TrendChart goal={goal} version={version} />

      {open && (
        <LogSheet key={`${open.key}-${date}`} m={open} value={value(open)} note={noteOf(open)} goal={goal(open)} onClose={() => setOpen(null)}
          onSet={(v) => save(open, { [open.field]: v })} onNote={(v) => open.note && save(open, { [open.note.field]: v })} onGoal={(v) => setGoal(open.key, v)} />
      )}
    </>
  );
}
