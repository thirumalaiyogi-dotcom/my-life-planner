"use client";

import { useState } from "react";
import { MoneyProvider, useMoney } from "@/hooks/useMoney";
import { useToast } from "@/components/Toast";
import { Segmented } from "@/components/ui";
import { inr2, type Tx, type TxType } from "@/lib/money";
import OverviewTab from "@/components/money/OverviewTab";
import EntriesTab from "@/components/money/EntriesTab";
import AccountsTab from "@/components/money/AccountsTab";
import PlanTab from "@/components/money/PlanTab";
import TxSheet from "@/components/money/TxSheet";
import Categories from "@/components/money/Categories";
import ExportSheet from "@/components/money/ExportSheet";
import { budgetAlert } from "@/components/money/alerts";
import { periodFor, type Period } from "@/components/money/Period";
import { t } from "@/lib/t";

type Tab = "overview" | "entries" | "accounts" | "plan";
/** Short tab names (Tamil words are long), falling back to the normal word. */
const tab = (x: string) => { const v = t(`mtab:${x}`); return v.startsWith("mtab:") ? t(x) : v; };

/** The Money screen: overview, every entry, accounts and plans, with one Add button. */
function Money() {
  const m = useMoney();
  const toast = useToast();
  const [tabNow, setTab] = useState<Tab>("overview");
  const [period, setPeriod] = useState<Period>(() => periodFor("month"));
  const [sheet, setSheet] = useState<null | "cats" | "export" | { add: TxType } | { tx: Tx }>(null);

  async function saved(tx: Omit<Tx, "id">, isNew: boolean) {
    await m.reload();
    if (!isNew) return;
    const what = tx.type === "transfer" ? t("Moved {x}", { x: inr2(tx.amount) })
      : t("Added {x} · {c}", { x: inr2(tx.amount), c: m.catLabel(tx.type === "income" ? "income" : "expense", tx.category, tx.subcategory) });
    toast(what);
    if (tx.type === "expense" && tx.category) {
      const warn = await budgetAlert({ date: tx.date, category: tx.category, catLabel: m.catLabel("expense", tx.category),
        alertPct: m.settings.alert_pct, dailyLimit: m.settings.daily_limit, catBudget: m.catBudgets[tx.category] });
      if (warn) toast(`⚠️ ${warn}`, "info");
    }
  }

  const add = "tap min-h-12 rounded-full font-bold text-[15px] flex items-center justify-center gap-1.5 px-2";
  return (
    <div className="flex flex-col gap-3">
      {m.error && <p role="alert" className="text-sm text-bad">{m.error}</p>}
      <div className="grid grid-cols-[1fr_1fr_auto] gap-2">
        <button onClick={() => setSheet({ add: "expense" })} className={`${add} bg-[#ff8a7a] text-[#111] shadow-card`}>− {t("Expense")}</button>
        <button onClick={() => setSheet({ add: "income" })} className={`${add} bg-[#9be27a] text-[#111] shadow-card`}>+ {t("Income")}</button>
        <button onClick={() => setSheet({ add: "transfer" })} aria-label={t("Transfer")} title={t("Transfer")} className={`${add} bg-surface shadow-card w-12`}>⇄</button>
      </div>
      <Segmented label={t("Money")} value={tabNow} onChange={setTab}
        options={[["overview", tab("Overview")], ["entries", tab("Entries")], ["accounts", tab("Accounts")], ["plan", tab("Plan")]]} />

      {!m.ready ? null : tabNow === "overview" ? <OverviewTab period={period} setPeriod={setPeriod} onOpenTab={setTab} onPaid={(x) => toast(x)} />
        : tabNow === "entries" ? <EntriesTab period={period} setPeriod={setPeriod} onOpen={(tx) => setSheet({ tx })} />
        : tabNow === "accounts" ? <AccountsTab onTransfer={() => setSheet({ add: "transfer" })} onOpenTx={(tx) => setSheet({ tx })} />
        : <PlanTab />}

      <div className="grid grid-cols-2 gap-2 pt-1">
        <button onClick={() => setSheet("cats")} className="tap min-h-12 rounded-2xl bg-surface shadow-card font-semibold text-sm">🏷️ {t("Categories")}</button>
        <button onClick={() => setSheet("export")} className="tap min-h-12 rounded-2xl bg-surface shadow-card font-semibold text-sm">⬇️ {t("Export & backup")}</button>
      </div>
      <p className="text-xs text-muted text-center px-4">{t("You type every entry yourself. The app never asks for bank passwords or UPI PIN and does not read your bank.")}</p>

      {sheet === "cats" && <Categories onClose={() => setSheet(null)} />}
      {sheet === "export" && <ExportSheet period={period} onClose={() => setSheet(null)} />}
      {sheet && typeof sheet === "object" && "add" in sheet && <TxSheet startType={sheet.add} onClose={() => setSheet(null)} onSaved={saved} />}
      {sheet && typeof sheet === "object" && "tx" in sheet && <TxSheet tx={sheet.tx} onClose={() => setSheet(null)} onSaved={saved} />}
    </div>
  );
}

export default function FinanceTab() {
  return <MoneyProvider><Money /></MoneyProvider>;
}
