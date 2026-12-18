"use client";

import { useEffect, useState } from "react";
import { loadTx, useMoney } from "@/hooks/useMoney";
import { inr2, type Tx, type TxType } from "@/lib/money";
import { formatLong } from "@/lib/dates";
import PeriodPicker, { type Period } from "./Period";
import TxRow from "./TxRow";
import { Card, EmptyState, LoadingRows } from "@/components/ui";
import { haptic } from "@/lib/haptic";
import { t } from "@/lib/t";

/** Every entry in a period, by day, with search and filters (type, account, category). */
export default function EntriesTab({ period, setPeriod, onOpen }: { period: Period; setPeriod: (p: Period) => void; onOpen: (tx: Tx) => void }) {
  const m = useMoney();
  const [list, setList] = useState<Tx[] | null>(null);
  const [q, setQ] = useState("");
  const [type, setType] = useState<"all" | TxType>("all");
  const [acc, setAcc] = useState("");
  const [cat, setCat] = useState("");

  useEffect(() => {
    let alive = true;
    loadTx(period.from, period.to).then((x) => { if (alive) setList(x); });
    return () => { alive = false; };
  }, [period.from, period.to, m.ver]);

  const term = q.trim().toLowerCase();
  const shown = (list ?? []).filter((x) =>
    (type === "all" || x.type === type) &&
    (!acc || x.account_id === acc || x.to_account === acc) &&
    (!cat || `${x.type === "income" ? "income" : "expense"}:${x.category}` === cat) &&
    (!term || [x.note, x.category && m.catLabel(x.type === "income" ? "income" : "expense", x.category, x.subcategory), String(x.amount), m.account(x.account_id)?.name]
      .some((v) => v && v.toLowerCase().includes(term))));
  const days = [...new Set(shown.map((x) => x.date))];
  const sum = (k: TxType) => shown.filter((x) => x.type === k).reduce((a, x) => a + x.amount, 0);
  const chip = (on: boolean) => `tap shrink-0 min-h-11 px-4 rounded-full text-sm font-semibold whitespace-nowrap ${on ? "bg-mustard text-[#111] font-bold ring-[2.5px] ring-[color:var(--outline)]" : "bg-surface shadow-card text-ink"}`;
  const sel = "h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface px-2 text-sm";

  return (
    <div className="flex flex-col gap-3">
      <PeriodPicker value={period} onChange={setPeriod} />
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Search notes, categories, amounts")} aria-label={t("Search")}
        className="h-12 rounded-2xl border border-line bg-surface px-4 outline-none focus:border-brand" />
      <div role="radiogroup" aria-label={t("Type")} className="flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1 pb-0.5">
        {([["all", "All"], ["expense", "Expense"], ["income", "Income"], ["transfer", "Transfer"]] as const).map(([k, l]) => (
          <button key={k} role="radio" aria-checked={type === k} onClick={() => { haptic("select"); setType(k); }} className={chip(type === k)}>{t(l)}</button>
        ))}
      </div>
      <div className="flex gap-2">
        <select value={acc} onChange={(e) => setAcc(e.target.value)} aria-label={t("Account")} className={sel}>
          <option value="">{t("All accounts")}</option>
          {m.accounts.map((a) => <option key={a.id} value={a.id}>{a.emoji} {a.name}</option>)}
        </select>
        <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label={t("Category")} className={sel}>
          <option value="">{t("All categories")}</option>
          {m.cats.filter((c) => !c.parent_id).map((c) => <option key={c.id} value={`${c.kind}:${c.name}`}>{c.emoji} {m.catLabel(c.kind, c.name)}</option>)}
        </select>
      </div>

      {list && shown.length > 0 && (
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-2xl bg-surface shadow-card px-3 py-2"><p className="text-xs text-muted">{t("Spent")}</p><p className="font-bold tabular-nums">{inr2(sum("expense"))}</p></div>
          <div className="rounded-2xl bg-surface shadow-card px-3 py-2"><p className="text-xs text-muted">{t("Received")}</p><p className="font-bold tabular-nums text-good">{inr2(sum("income"))}</p></div>
        </div>
      )}

      {!list ? <Card><LoadingRows rows={3} /></Card> : shown.length === 0 ? (
        <Card><EmptyState icon="wallet" title={t("No entries here.")} text={t("Tap + Add to record money spent or received.")} /></Card>
      ) : days.map((d) => {
        const rows = shown.filter((x) => x.date === d);
        const out = rows.filter((x) => x.type === "expense").reduce((a, x) => a + x.amount, 0);
        return (
          <section key={d} aria-label={formatLong(d)}>
            <div className="flex justify-between items-baseline px-1 mb-1">
              <h3 className="text-sm font-bold text-muted">{formatLong(d)}</h3>
              {out > 0 && <span className="text-xs text-muted tabular-nums">−{inr2(out)}</span>}
            </div>
            <Card className="py-0.5"><ul className="[&>li:last-child>button]:border-b-0">{rows.map((x) => <TxRow key={x.type + x.id} tx={x} onOpen={() => onOpen(x)} />)}</ul></Card>
          </section>
        );
      })}
    </div>
  );
}
