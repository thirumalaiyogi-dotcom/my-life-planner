"use client";

import { useState } from "react";
import { addDays, formatLong, todayISO } from "@/lib/dates";
import { PageHeader } from "@/components/ui";
import HealthTab from "@/components/track/HealthTab";
import GrowthTab from "@/components/track/GrowthTab";
import FinanceTab from "@/components/track/FinanceTab";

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
      <PageHeader title="Track" />
      <div role="tablist" className="grid grid-cols-3 bg-[#eae8f6] rounded-2xl p-1 mb-4">
        {TABS.map((t) => (
          <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}
            className={`h-10 rounded-xl text-sm ${tab === t.key ? "bg-white font-bold" : "text-muted font-semibold"}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab !== "finance" && (
        <div className="flex items-center justify-between bg-white rounded-2xl px-2 mb-3">
          <button onClick={() => setDate((d) => addDays(d, -1))} aria-label="Previous day" className="size-11 text-brand font-bold text-xl">‹</button>
          <div className="text-center">
            <p className="font-bold">{isToday ? "Today" : formatLong(date)}</p>
            {!isToday && <button onClick={() => setDate(todayISO())} className="text-xs text-brand font-semibold">Back to today</button>}
          </div>
          <button onClick={() => setDate((d) => addDays(d, 1))} disabled={isToday} aria-label="Next day" className="size-11 text-brand font-bold text-xl disabled:opacity-30">›</button>
        </div>
      )}

      {tab === "health" && <HealthTab key={date} date={date} />}
      {tab === "growth" && <GrowthTab key={date} date={date} />}
      {tab === "finance" && <FinanceTab />}
    </>
  );
}
