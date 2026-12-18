"use client";

import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { cssVar } from "@/lib/theme";
import { t } from "@/lib/t";

/** Tasks done / pending per day (split out so recharts loads only on the Reports screen). */
export default function ReportChart({ data, best, month }: { data: { day: string; Done: number; Pending: number }[]; best: number; month: boolean }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={cssVar("--line", "#eeedf4")} strokeDasharray="4 4" />
        <XAxis dataKey="day" tick={{ fill: cssVar("--muted", "#5b5a6e") }} tickLine={false} axisLine={false} fontSize={11} interval={month ? 4 : 0} />
        <YAxis width={36} allowDecimals={false} tick={{ fill: cssVar("--muted", "#5b5a6e") }} tickLine={false} axisLine={false} fontSize={11} />
        <Tooltip cursor={{ fill: cssVar("--segment", "#f6f5fb") }} contentStyle={{ background: cssVar("--surface", "#fff"), border: `2px solid ${cssVar("--outline", "#111")}`, borderRadius: 12, color: cssVar("--ink", "#1b1a2e") }} />
        <Bar dataKey="Done" name={t("Done")} stackId="a" fill="#7cc8ff" stroke={cssVar("--outline", "#111")} strokeWidth={2}>
          {data.map((c, i) => <Cell key={i} fill={i === best ? "#ffc93c" : "#7cc8ff"} />)}
        </Bar>
        <Bar dataKey="Pending" name={t("Pending")} stackId="a" fill={cssVar("--field", "#fff")} stroke={cssVar("--outline", "#111")} strokeWidth={2} radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
