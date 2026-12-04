"use client";

import { useState } from "react";
import { addDays, formatLong, todayISO } from "@/lib/dates";
import { PageHeader } from "@/components/ui";
import HealthTab from "@/components/track/HealthTab";
import GrowthTab from "@/components/track/GrowthTab";
import FinanceTab from "@/components/track/FinanceTab";
import { t } from "@/lib/t";

const TABS = [
  { key: "health", label: "Health" },
  { key: "growth", label: "Growth" },
  { key: "finance", label: "Finance" },
] as const;
type Tab = (typeof TABS)[number]["key"];

export default function TrackPage() {
  const [tab, setTab] = useState<Tab>("health");
  const [date, setDate] = useState(todayISO);
  const isToday = date === todayISO();

  return (
    <>
      <PageHeader title={t("Track")} />
      <div role="tablist" className="grid grid-cols-3 bg-segment rounded-2xl p-1 mb-4">
        {TABS.map((x) => (
          <button key={x.key} role="tab" aria-selected={tab === x.key} onClick={() => setTab(x.key)}
            className={`h-10 rounded-xl text-sm ${tab === x.key ? "bg-surface font-bold" : "text-muted font-semibold"}`}>
            {t(x.label)}
          </button>
        ))}
      </div>

      {tab !== "finance" && (
        <div className="flex items-center justify-between bg-surface rounded-2xl px-2 mb-3">
          <button onClick={() => setDate((d) => addDays(d, -1))} aria-label={t("Previous day")} className="size-11 text-brand font-bold text-xl">‹</button>
          <div className="text-center">
            <p className="font-bold">{isToday ? t("Today") : formatLong(date)}</p>
            {!isToday && <button onClick={() => setDate(todayISO())} className="text-xs text-brand font-semibold">{t("Back to today")}</button>}
          </div>
          <button onClick={() => setDate((d) => addDays(d, 1))} disabled={isToday} aria-label={t("Next day")} className="size-11 text-brand font-bold text-xl disabled:opacity-30">›</button>
        </div>
      )}

      {tab === "health" && <HealthTab key={date} date={date} />}
      {tab === "growth" && <GrowthTab key={date} date={date} />}
      {tab === "finance" && <FinanceTab />}
    </>
  );
}
