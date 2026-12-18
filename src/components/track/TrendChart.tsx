"use client";

import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { createClient } from "@/lib/supabase/client";
import { addDays, todayISO } from "@/lib/dates";
import { METRICS, type Metric } from "@/lib/trackers";
import { Card, Segmented } from "@/components/ui";
import { cssVar } from "@/lib/theme";
import { locale, t } from "@/lib/t";
import Icon from "@/components/Icon";
import { fmt } from "./Rings";

/** Bar chart of one metric over the last 7 or 30 days, with the goal line, average and best day. */
export default function TrendChart({ goal, version }: { goal: (m: Metric) => number; version: number }) {
  const [key, setKey] = useState("water");
  const [span, setSpan] = useState<"7" | "30">("7");
  const [rows, setRows] = useState<Record<string, number>>({});
  const m = METRICS.find((x) => x.key === key)!;
  const today = todayISO();
  const from = addDays(today, -(Number(span) - 1));

  useEffect(() => {
    let alive = true;
    createClient().from(m.table).select(`log_date,${m.field}`).gte("log_date", from).lte("log_date", today).then(({ data }) => {
      if (!alive) return;
      const r: Record<string, number> = {};
      ((data ?? []) as unknown as Record<string, number | string>[]).forEach((x) => { r[String(x.log_date)] = Number(x[m.field]) || 0; });
      setRows(r);
    });
    return () => { alive = false; };
  }, [m.table, m.field, from, today, version]);

  const g = goal(m);
  const data = useMemo(() => Array.from({ length: Number(span) }, (_, i) => {
    const d = addDays(from, i);
    const dt = new Date(d + "T00:00");
    return { d, label: span === "7" ? dt.toLocaleDateString(locale(), { weekday: "short" }) : String(dt.getDate()), v: rows[d] ?? 0 };
  }), [rows, from, span]);
  const logged = data.filter((x) => x.v > 0);
  const avg = logged.length ? logged.reduce((s, x) => s + x.v, 0) / logged.length : 0;
  const best = logged.reduce<{ d: string; v: number } | null>((b, x) => (!b || x.v > b.v ? x : b), null);
  const hit = data.filter((x) => x.v >= g).length;

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="card-title"><span className="size-7 rounded-lg bg-mustard text-[#111] ring-2 ring-[color:var(--outline)] grid place-items-center"><Icon name="trend" size={16} stroke={2.2} /></span>{t("Trends")}</h2>
        <div className="ml-auto w-40 max-w-full"><Segmented label={t("Period")} value={span} onChange={setSpan} options={[["7", t("Week")], ["30", t("Month")]]} /></div>
      </div>
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-1.5 px-1.5 -my-1 py-1.5" role="tablist" aria-label={t("Metric")}>
        {METRICS.map((x) => (
          <button key={x.key} role="tab" aria-selected={x.key === key} onClick={() => setKey(x.key)}
            className={`tap shrink-0 min-h-12 px-3 rounded-full text-sm font-semibold ${x.key === key ? "bg-mustard text-[#111] font-bold ring-[2.5px] ring-[color:var(--outline)]" : "bg-field ring-2 ring-[color:var(--outline)]/50"}`}>{x.emoji} {t(x.label)}</button>
        ))}
      </div>
      <div className="h-52" role="img" aria-label={`${t(m.label)} · ${t("Average")} ${fmt(avg, m)}`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
            <XAxis dataKey="label" tick={{ fill: cssVar("--muted", "#5b5a6e") }} tickLine={false} axisLine={false} fontSize={11} interval={span === "30" ? 4 : "preserveStartEnd"} minTickGap={2} />
            <YAxis tick={{ fill: cssVar("--muted", "#5b5a6e") }} tickLine={false} axisLine={false} fontSize={11} width={44}
              tickFormatter={(v: number) => fmt(v, m)} />
            <Tooltip cursor={{ fill: cssVar("--segment", "#f6f5fb") }} formatter={(v) => [`${fmt(Number(v), m)} ${t(m.unit)}`, t(m.label)]}
              contentStyle={{ background: cssVar("--surface", "#fff"), border: "none", borderRadius: 12, color: cssVar("--ink", "#1b1a2e") }} />
            <ReferenceLine y={g} stroke={cssVar("--good", "#16a878")} strokeDasharray="5 4" />
            <Bar dataKey="v" radius={[6, 6, 0, 0]} maxBarSize={36} stroke={cssVar("--outline", "#111")} strokeWidth={2}>
              {data.map((x) => <Cell key={x.d} fill={x.d === today ? "#ffc93c" : x.v >= g ? "#9be27a" : "#8fd3ff"} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-2xl bg-field shadow-card py-2"><p className="font-number text-lg">{fmt(avg, m)}</p><p className="text-[11px] text-muted">{t("Average")}</p></div>
        <div className="rounded-2xl bg-field shadow-card py-2"><p className="font-number text-lg">{best ? fmt(best.v, m) : "—"}</p><p className="text-[11px] text-muted">{t("Best day")}</p></div>
        <div className="rounded-2xl bg-good-soft py-2"><p className="text-lg font-extrabold text-good">{hit}/{span}</p><p className="text-[11px] text-muted">{t("Goal reached")}</p></div>
      </div>
      <p className="text-xs text-muted">- - - {t("Green line = your daily goal")}</p>
    </Card>
  );
}
