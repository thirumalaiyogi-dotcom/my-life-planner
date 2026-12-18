"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { loadTx, useMoney } from "@/hooks/useMoney";
import { inr, inr2, type Schedule, type Tx } from "@/lib/money";
import { addDays, todayISO, toISODate } from "@/lib/dates";
import { Card, EmptyState, LoadingRows, ProgressBar, SectionTitle } from "@/components/ui";
import CountUp from "@/components/CountUp";
import PeriodPicker, { type Period } from "./Period";
import { locale, t } from "@/lib/t";

/** Next date of a repeating entry. Month and year steps keep the day, or use the month's last day. */
export function nextOn(every: Schedule["every"], iso: string): string | null {
  if (every === "once") return null;
  if (every === "daily") return addDays(iso, 1);
  if (every === "weekly") return addDays(iso, 7);
  const [y, m, d] = iso.split("-").map(Number);
  const ny = every === "yearly" ? y + 1 : y, nm = every === "yearly" ? m - 1 : m;
  const last = new Date(ny, nm + 1, 0).getDate();
  return toISODate(new Date(ny, nm, Math.min(d, last)));
}

/** Record a bill as paid (once per due date) and move it to its next date. */
export async function payBill(s: Schedule) {
  const db = createClient();
  const today = todayISO();
  const date = s.next_on < today ? s.next_on : today;
  const base = { amount: s.amount, subcategory: s.subcategory, note: s.title, account_id: s.account_id, method: s.method, schedule_id: s.id };
  const { error } = s.kind === "expense"
    ? await db.from("expenses").insert({ ...base, spent_on: date, category: s.category })
    : await db.from("incomes").insert({ ...base, received_on: date, source: s.category });
  // 23505 = this due date was already recorded (a double tap): just move on.
  if (error && error.code !== "23505") return error.message;
  const next = nextOn(s.every, s.next_on);
  const done = !next || (s.end_on != null && next > s.end_on);
  await db.from("money_schedules").update(done ? { active: false } : { next_on: next }).eq("id", s.id);
  return null;
}

function shortDay(iso: string) {
  return new Date(iso + "T00:00").toLocaleDateString(locale(), { day: "numeric", month: "short" });
}

/** Simple vertical bars (one or two series), thin, rounded at the top, with hover titles. */
function Bars({ groups, series, label }: { groups: { label: string; title: string; values: number[] }[]; series: { name: string; color: string }[]; label: string }) {
  const max = Math.max(1, ...groups.flatMap((g) => g.values));
  const every = Math.ceil(groups.length / 8);
  return (
    <figure aria-label={label} className="flex flex-col gap-2">
      {series.length > 1 && (
        <div className="flex gap-4 text-xs text-muted font-semibold">
          {series.map((s) => <span key={s.name} className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: s.color }} />{s.name}</span>)}
        </div>
      )}
      <div className="relative h-36 flex items-end gap-[3px] border-b-2 border-[color:var(--outline)]">
        {groups.map((g, i) => (
          <div key={i} title={g.title} role="img" aria-label={g.title} className="flex-1 min-w-0 h-full flex items-end justify-center gap-[2px] hover:bg-segment/60 rounded-t">
            {g.values.map((v, j) => (
              <div key={j} className="flex-1 max-w-4 rounded-t-[4px] ring-[1.5px] ring-[color:var(--outline)]" style={{ height: `${v > 0 ? Math.max(2, (v / max) * 100) : 0}%`, background: series[j].color }} />
            ))}
          </div>
        ))}
      </div>
      <div className="flex gap-[2px] text-[10px] text-muted">
        {groups.map((g, i) => <span key={i} className="flex-1 min-w-0 text-center whitespace-nowrap overflow-visible">{i % every === 0 ? g.label : ""}</span>)}
      </div>
    </figure>
  );
}

export default function OverviewTab({ period, setPeriod, onOpenTab, onPaid }: {
  period: Period; setPeriod: (p: Period) => void; onOpenTab: (tab: "accounts" | "plan") => void; onPaid: (msg: string) => void;
}) {
  const m = useMoney();
  const [list, setList] = useState<Tx[] | null>(null);
  const [six, setSix] = useState<Tx[]>([]);
  const [budget, setBudget] = useState(0);
  const [monthSpent, setMonthSpent] = useState<Record<string, number>>({});
  const today = todayISO();
  const month = today.slice(0, 7);

  useEffect(() => {
    let alive = true;
    loadTx(period.from, period.to).then((x) => { if (alive) setList(x); });
    return () => { alive = false; };
  }, [period.from, period.to, m.ver]);

  useEffect(() => {
    let alive = true;
    const [y, mo] = month.split("-").map(Number);
    const start6 = toISODate(new Date(y, mo - 6, 1));
    Promise.all([
      loadTx(start6, toISODate(new Date(y, mo, 0))),
      createClient().from("budgets").select("amount").eq("month", `${month}-01`).maybeSingle(),
    ]).then(([rows, b]) => {
      if (!alive) return;
      setSix(rows);
      setBudget(Number(b.data?.amount ?? 0));
      const spent: Record<string, number> = {};
      for (const r of rows) if (r.type === "expense" && r.date.startsWith(month)) spent[r.category ?? ""] = (spent[r.category ?? ""] ?? 0) + r.amount;
      setMonthSpent(spent);
    });
    return () => { alive = false; };
  }, [month, m.ver]);

  const sum = (k: Tx["type"], rows = list ?? []) => rows.filter((x) => x.type === k).reduce((a, x) => a + x.amount, 0);
  const income = sum("income"), spent = sum("expense"), saved = income - spent;
  const active = m.accounts.filter((a) => !a.archived);
  const total = active.reduce((a, x) => a + (m.balances[x.id]?.balance ?? x.opening), 0);

  const top = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of list ?? []) if (r.type === "expense") map.set(r.category ?? "", (map.get(r.category ?? "") ?? 0) + r.amount);
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [list]);

  // Spending in the period: per day, or per month for a year / long custom range.
  const daily = useMemo(() => {
    const days = Math.round((Date.parse(period.to) - Date.parse(period.from)) / 864e5) + 1;
    const byMonth = days > 62;
    const map = new Map<string, number>();
    for (const r of list ?? []) if (r.type === "expense") { const k = byMonth ? r.date.slice(0, 7) : r.date; map.set(k, (map.get(k) ?? 0) + r.amount); }
    const keys: string[] = [];
    if (byMonth) { for (let d = period.from.slice(0, 7); d <= period.to.slice(0, 7); ) { keys.push(d); const [y, mo] = d.split("-").map(Number); d = toISODate(new Date(y, mo, 1)).slice(0, 7); } }
    else for (let d = period.from; d <= period.to && keys.length < 62; d = addDays(d, 1)) keys.push(d);
    return keys.map((k) => {
      const v = map.get(k) ?? 0;
      const lbl = byMonth ? new Date(k + "-01T00:00").toLocaleDateString(locale(), { month: "short" }) : k.slice(8).replace(/^0/, "");
      return { label: lbl, title: `${byMonth ? lbl : shortDay(k)}: ${inr(v)}`, values: [v] };
    });
  }, [list, period.from, period.to]);

  const months = useMemo(() => {
    const [y, mo] = month.split("-").map(Number);
    return Array.from({ length: 6 }, (_, i) => {
      const k = toISODate(new Date(y, mo - 6 + i, 1)).slice(0, 7);
      const rows = six.filter((r) => r.date.startsWith(k));
      const inc = sum("income", rows), out = sum("expense", rows);
      const lbl = new Date(k + "-01T00:00").toLocaleDateString(locale(), { month: "short" });
      return { label: lbl, title: `${lbl}: ${t("Income")} ${inr(inc)} · ${t("Spent")} ${inr(out)}`, values: [inc, out] };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [six, month]);

  const bills = m.schedules.filter((s) => s.active && s.next_on <= addDays(today, 30)).slice(0, 6);
  const monthTotal = Object.values(monthSpent).reduce((a, x) => a + x, 0);
  const todaySpent = six.filter((r) => r.type === "expense" && r.date === today).reduce((a, x) => a + x.amount, 0);
  const catBudgets = Object.entries(m.catBudgets).map(([c, amt]) => ({ c, amt, spent: monthSpent[c] ?? 0 })).sort((a, b) => b.spent / b.amt - a.spent / a.amt).slice(0, 4);
  const hasBudgets = budget > 0 || !!m.settings.daily_limit || catBudgets.length > 0;
  const barColor = (pct: number) => (pct > 100 ? "bg-bad" : pct >= m.settings.alert_pct ? "bg-streak" : "bg-good");
  const owed = m.loans.filter((l) => !l.closed).map((l) => ({ l, left: l.amount - m.payments.filter((p) => p.loan_id === l.id).reduce((a, p) => a + p.amount, 0) }));
  const toGet = owed.filter((x) => x.l.direction === "lent").reduce((a, x) => a + x.left, 0);
  const toPay = owed.filter((x) => x.l.direction === "borrowed").reduce((a, x) => a + x.left, 0);

  return (
    <div className="flex flex-col gap-3">
      <PeriodPicker value={period} onChange={setPeriod} />

      <section className="rounded-[28px] p-5 text-[#111] bg-[#ffe7a0] shadow-card flex flex-col gap-3">
        <button onClick={() => onOpenTab("accounts")} className="text-left">
          <p className="text-sm text-[#111]/75 font-medium">{t("Total balance")}</p>
          <p className="font-number text-4xl tracking-tight tabular-nums"><CountUp value={total} format={inr} /></p>
          <p className="text-xs text-[#111]/70">{t("{n} accounts", { n: active.length })} ›</p>
        </button>
        <div className="grid grid-cols-3 gap-2">
          {[[t("Income"), income], [t("Spent"), spent], [saved < 0 ? t("Overspent") : t("Net saved"), Math.abs(saved)]].map(([l, v]) => (
            <div key={l as string} className="rounded-2xl bg-[#fff8e7] ring-2 ring-[#111] px-2.5 py-2 min-w-0">
              <p className="text-[11px] text-[#111]/75 truncate">{l}</p>
              <p className="font-extrabold tabular-nums text-[15px] truncate">{list ? inr(v as number) : "…"}</p>
            </div>
          ))}
        </div>
      </section>

      {hasBudgets && (
        <Card className="flex flex-col gap-3">
          <SectionTitle title={t("Budget this month")} action={<button onClick={() => onOpenTab("plan")} className="text-sm font-bold underline underline-offset-4 min-h-11 px-1">{t("Edit")}</button>} />
          {budget > 0 && (
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between text-sm"><span className="font-semibold">{t("Month")}</span>
                <span className={`tabular-nums ${monthTotal > budget ? "text-bad font-bold" : "text-muted"}`}>{inr(monthTotal)} / {inr(budget)}</span></div>
              <ProgressBar value={(monthTotal / budget) * 100} label={t("Month")} color={barColor((monthTotal / budget) * 100)} />
              <p className="text-xs text-muted">{monthTotal > budget ? t("{x} over budget", { x: inr(monthTotal - budget) }) : t("{x} left · {n}% used", { x: inr(budget - monthTotal), n: Math.round((monthTotal / budget) * 100) })}</p>
            </div>
          )}
          {!!m.settings.daily_limit && (
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between text-sm"><span className="font-semibold">{t("Today")}</span>
                <span className={`tabular-nums ${todaySpent > m.settings.daily_limit ? "text-bad font-bold" : "text-muted"}`}>{inr(todaySpent)} / {inr(m.settings.daily_limit)}</span></div>
              <ProgressBar value={(todaySpent / m.settings.daily_limit) * 100} label={t("Today")} color={barColor((todaySpent / m.settings.daily_limit) * 100)} />
            </div>
          )}
          {catBudgets.map(({ c, amt, spent: s }) => (
            <div key={c} className="flex flex-col gap-1.5">
              <div className="flex justify-between text-sm gap-2"><span className="font-semibold truncate">{m.catEmoji("expense", c)} {m.catLabel("expense", c)}</span>
                <span className={`tabular-nums shrink-0 ${s > amt ? "text-bad font-bold" : "text-muted"}`}>{inr(s)} / {inr(amt)}</span></div>
              <ProgressBar value={(s / amt) * 100} label={m.catLabel("expense", c)} color={barColor((s / amt) * 100)} />
            </div>
          ))}
        </Card>
      )}

      {bills.length > 0 && (
        <Card>
          <SectionTitle title={t("Bills & repeating")} action={<button onClick={() => onOpenTab("plan")} className="text-sm font-bold underline underline-offset-4 min-h-11 px-1">{t("All")}</button>} />
          <ul>
            {bills.map((s) => {
              const late = s.next_on < today;
              return (
                <li key={s.id} className="flex items-center gap-3 py-2 border-b border-line last:border-b-0 min-h-14">
                  <span className="size-10 rounded-2xl bg-mustard/60 ring-2 ring-[color:var(--outline)] grid place-items-center text-lg shrink-0" aria-hidden="true">{m.catEmoji(s.kind, s.category)}</span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-semibold truncate">{s.title}</span>
                    <span className={`block text-xs ${late ? "text-bad font-semibold" : "text-muted"}`}>
                      {late ? t("Overdue · {d}", { d: shortDay(s.next_on) }) : s.next_on === today ? t("Due today") : shortDay(s.next_on)}
                      {s.auto ? ` · ${t("Auto")}` : ""}
                    </span>
                  </span>
                  <span className={`font-bold tabular-nums shrink-0 ${s.kind === "income" ? "text-good-ink" : ""}`}>{inr2(s.amount)}</span>
                  {!s.auto && (
                    <button onClick={async () => { const e = await payBill(s); if (!e) { onPaid(t("{x} marked paid", { x: s.title })); m.reload(); } }}
                      className="tap shrink-0 min-h-11 px-2.5 rounded-xl bg-mustard text-[#111] ring-2 ring-[color:var(--outline)] text-[13px] font-bold">{s.kind === "income" ? t("Got it") : t("Paid")}</button>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      <Card className="flex flex-col gap-3">
        <SectionTitle title={t("Where it went")} />
        {!list ? <LoadingRows rows={2} /> : top.length === 0 ? <EmptyState icon="wallet" title={t("No spending in this period.")} /> : (
          <ul className="flex flex-col gap-2.5">
            {top.slice(0, 6).map(([c, v]) => (
              <li key={c} className="flex flex-col gap-1">
                <div className="flex justify-between text-sm gap-2">
                  <span className="font-semibold truncate">{m.catEmoji("expense", c)} {m.catLabel("expense", c)}</span>
                  <span className="tabular-nums shrink-0"><b>{inr(v)}</b> <span className="text-muted">· {Math.round((v / spent) * 100)}%</span></span>
                </div>
                <div className="h-3 rounded-full bg-field ring-2 ring-[color:var(--outline)] overflow-hidden"><div className="h-full rounded-full" style={{ width: `${(v / top[0][1]) * 100}%`, background: m.catColor("expense", c) }} /></div>
              </li>
            ))}
          </ul>
        )}
        {list && spent > 0 && daily.length > 1 && (
          <>
            <h3 className="text-sm font-bold text-muted pt-1">{t("Spending")}</h3>
            <Bars label={t("Spending")} groups={daily} series={[{ name: t("Spent"), color: "#ff8a7a" }]} />
          </>
        )}
      </Card>

      <Card className="flex flex-col gap-2">
        <SectionTitle title={t("Income vs spending · 6 months")} />
        <Bars label={t("Income vs spending · 6 months")} groups={months} series={[{ name: t("Income"), color: "#9be27a" }, { name: t("Spent"), color: "#ff8a7a" }]} />
      </Card>

      <Card>
        <SectionTitle title={t("Accounts")} action={<button onClick={() => onOpenTab("accounts")} className="text-sm font-bold underline underline-offset-4 min-h-11 px-1">{t("All")}</button>} />
        <ul>
          {active.slice(0, 5).map((a) => {
            const b = m.balances[a.id]?.balance ?? a.opening;
            return (
              <li key={a.id} className="flex items-center gap-3 py-2 border-b border-line last:border-b-0 min-h-12">
                <span className="text-xl" aria-hidden="true">{a.emoji}</span>
                <span className="flex-1 font-semibold truncate">{a.name}</span>
                <span className={`font-bold tabular-nums ${b < 0 ? "text-bad" : ""}`}>{inr2(b)}</span>
              </li>
            );
          })}
        </ul>
      </Card>

      {(toGet > 0 || toPay > 0 || m.savings.length > 0) && (
        <div className="grid grid-cols-2 gap-2">
          {(toGet > 0 || toPay > 0) && (
            <button onClick={() => onOpenTab("plan")} className="tap rounded-2xl bg-surface shadow-card p-3 text-left">
              <p className="text-xs text-muted">{t("To receive")}</p><p className="font-bold tabular-nums text-good-ink">{inr(toGet)}</p>
              <p className="text-xs text-muted mt-1">{t("To repay")}</p><p className="font-bold tabular-nums">{inr(toPay)}</p>
            </button>
          )}
          {m.savings.length > 0 && (
            <button onClick={() => onOpenTab("plan")} className="tap rounded-2xl bg-surface shadow-card p-3 text-left">
              <p className="text-xs text-muted">{t("Savings goals")}</p>
              <p className="font-bold tabular-nums">{inr(m.savings.reduce((a, g) => a + g.saved, 0))}</p>
              <p className="text-xs text-muted mt-1">{t("of {x}", { x: inr(m.savings.reduce((a, g) => a + g.target, 0)) })}</p>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
