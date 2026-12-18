"use client";

import { addDays, todayISO, toISODate } from "@/lib/dates";
import { mondayOf } from "@/lib/habitStats";
import { DayStepper } from "@/components/ui";
import { haptic } from "@/lib/haptic";
import { locale, t } from "@/lib/t";

export type PeriodKind = "day" | "week" | "month" | "year" | "custom";
export type Period = { kind: PeriodKind; from: string; to: string };

export function periodFor(kind: PeriodKind, anchor = todayISO()): Period {
  const [y, m] = anchor.split("-").map(Number);
  if (kind === "day") return { kind, from: anchor, to: anchor };
  if (kind === "week") { const s = mondayOf(anchor); return { kind, from: s, to: addDays(s, 6) }; }
  if (kind === "year") return { kind, from: `${y}-01-01`, to: `${y}-12-31` };
  if (kind === "month") return { kind, from: toISODate(new Date(y, m - 1, 1)), to: toISODate(new Date(y, m, 0)) };
  return { kind, from: toISODate(new Date(y, m - 1, 1)), to: anchor };
}

function shift(p: Period, n: number): Period {
  const [y, m] = p.from.split("-").map(Number);
  if (p.kind === "day") return periodFor("day", addDays(p.from, n));
  if (p.kind === "week") return periodFor("week", addDays(p.from, 7 * n));
  if (p.kind === "year") return periodFor("year", `${y + n}-01-01`);
  return periodFor("month", toISODate(new Date(y, m - 1 + n, 1)));
}

export function periodLabel(p: Period): string {
  const d = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso + "T00:00").toLocaleDateString(locale(), o);
  if (p.kind === "day") return d(p.from, { weekday: "short", day: "numeric", month: "short" });
  if (p.kind === "month") return d(p.from, { month: "long", year: "numeric" });
  if (p.kind === "year") return p.from.slice(0, 4);
  return `${d(p.from, { day: "numeric", month: "short" })} – ${d(p.to, { day: "numeric", month: "short", year: "numeric" })}`;
}

const KINDS: [PeriodKind, string][] = [["day", "Day"], ["week", "Week"], ["month", "Month"], ["year", "Year"], ["custom", "Custom"]];

/** Day · Week · Month · Year · Custom, with ‹ › to go back in time. */
export default function PeriodPicker({ value, onChange }: { value: Period; onChange: (p: Period) => void }) {
  const today = todayISO();
  const field = "h-12 w-full min-w-0 rounded-xl border border-line bg-surface px-2 outline-none focus:border-brand";
  return (
    <div className="flex flex-col gap-2">
      <div role="radiogroup" aria-label={t("Period")} className="flex flex-wrap gap-0.5 bg-surface shadow-card rounded-[1.6rem] p-1">
        {KINDS.map(([k, l]) => (
          <button key={k} type="button" role="radio" aria-checked={value.kind === k}
            onClick={() => { haptic("select"); onChange(k === "custom" ? { kind: "custom", from: value.from, to: value.to > today ? today : value.to } : periodFor(k)); }}
            className={`tap grow basis-0 whitespace-nowrap min-h-10 rounded-full text-[13px] leading-tight px-2 ${value.kind === k ? "bg-mustard font-bold text-[#111] ring-2 ring-[#111]" : "font-semibold"}`}>{t(l)}</button>
        ))}
      </div>
      {value.kind === "custom" ? (
        <div className="grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1 text-xs font-semibold text-muted">{t("From")}
            <input type="date" value={value.from} max={value.to} onChange={(e) => e.target.value && onChange({ ...value, from: e.target.value })} className={field} />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-muted">{t("To")}
            <input type="date" value={value.to} min={value.from} onChange={(e) => e.target.value && onChange({ ...value, to: e.target.value })} className={field} />
          </label>
        </div>
      ) : (
        <DayStepper label={periodLabel(value)} onPrev={() => onChange(shift(value, -1))} onNext={() => onChange(shift(value, 1))} nextDisabled={value.to >= today} />
      )}
    </div>
  );
}
