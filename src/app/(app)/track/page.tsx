"use client";

import { useState } from "react";
import { addDays, formatLong, todayISO } from "@/lib/dates";
import { DayStepper, PageHeader, Segmented } from "@/components/ui";
import HealthTab from "@/components/track/HealthTab";
import GrowthTab from "@/components/track/GrowthTab";
import { t } from "@/lib/t";

type Tab = "health" | "growth";

export default function HealthPage() {
  const [tab, setTab] = useState<Tab>("health");
  const [date, setDate] = useState(todayISO);
  const isToday = date === todayISO();

  return (
    <>
      <PageHeader title={t("Health & growth")} back="/profile" />
      <div className="mb-3"><Segmented label={t("Health & growth")} value={tab} onChange={setTab} options={[["health", t("Health")], ["growth", t("Growth")]]} /></div>
      <div className="mb-3">
        <DayStepper label={isToday ? t("Today") : formatLong(date)} onPrev={() => setDate((d) => addDays(d, -1))} onNext={() => setDate((d) => addDays(d, 1))} nextDisabled={isToday}
          sub={!isToday && <button onClick={() => setDate(todayISO())} className="text-xs text-brand font-semibold">{t("Back to today")}</button>} />
      </div>
      {tab === "health" ? <HealthTab key={date} date={date} /> : <GrowthTab key={date} date={date} />}
    </>
  );
}
