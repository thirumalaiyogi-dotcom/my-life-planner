"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useOnChange } from "@/lib/events";
import { createClient } from "@/lib/supabase/client";
import { DEFAULT_LABEL, type Account, type Balance, type Cat, type CatKind, type Loan, type LoanPayment, type MoneySettings, type Schedule, type Tx } from "@/lib/money";
import type { Saving } from "@/components/track/MoneySheets";
import { t } from "@/lib/t";

const num = (v: unknown) => Number(v ?? 0);

/** Everything the money screens share: categories, accounts and balances, plans, and a reload. */
type Money = {
  ready: boolean; error: string | null; ver: number;
  cats: Cat[]; accounts: Account[]; balances: Record<string, Balance>; settings: MoneySettings;
  catBudgets: Record<string, number>; schedules: Schedule[]; loans: Loan[]; payments: LoanPayment[]; savings: Saving[];
  unlinked: number;
  reload: () => Promise<void>;
  catOf: (kind: CatKind, name: string | null) => Cat | undefined;
  catLabel: (kind: CatKind, name: string | null, sub?: string | null) => string;
  catEmoji: (kind: CatKind, name: string | null) => string;
  catColor: (kind: CatKind, name: string | null) => string;
  account: (id: string | null) => Account | undefined;
};
const Ctx = createContext<Money | null>(null);

export function useMoney() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useMoney outside MoneyProvider");
  return v;
}

export function MoneyProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<Omit<Money, "reload" | "catOf" | "catLabel" | "catEmoji" | "catColor" | "account">>({
    ready: false, error: null, ver: 0, cats: [], accounts: [], balances: {}, settings: { daily_limit: null, alert_pct: 80 },
    catBudgets: {}, schedules: [], loans: [], payments: [], savings: [], unlinked: 0,
  });

  const reload = useCallback(async () => {
    const s = createClient();
    // First visit adds the default categories and a Cash wallet; then any repeating entries that are due are added.
    await s.rpc("money_setup");
    await s.rpc("money_run_schedules");
    const [c, a, b, st, cb, sc, l, p, sv, ue, ui] = await Promise.all([
      s.from("money_categories").select("id,kind,name,label,emoji,color,parent_id,sort").order("sort").order("created_at"),
      s.from("money_accounts").select("id,name,kind,opening,emoji,color,archived,sort").order("sort").order("created_at"),
      s.rpc("money_balances"),
      s.from("money_settings").select("daily_limit,alert_pct").maybeSingle(),
      s.from("money_category_budgets").select("category,amount"),
      s.from("money_schedules").select("id,title,kind,amount,category,subcategory,account_id,method,every,next_on,end_on,auto,remind_days,active").order("next_on"),
      s.from("money_loans").select("id,person,direction,amount,given_on,due_on,account_id,note,closed").order("given_on", { ascending: false }),
      s.from("money_loan_payments").select("id,loan_id,amount,paid_on,account_id,note").order("paid_on"),
      s.from("savings_goals").select("id,title,target,saved").order("created_at"),
      s.from("expenses").select("id", { count: "exact", head: true }).is("account_id", null),
      s.from("incomes").select("id", { count: "exact", head: true }).is("account_id", null),
    ]);
    const err = [c, a, b, st, cb, sc, l, p, sv].find((x) => x.error)?.error;
    const balances: Record<string, Balance> = {};
    for (const r of (b.data ?? []) as { account_id: string; money_in: number; money_out: number; balance: number }[])
      balances[r.account_id] = { money_in: num(r.money_in), money_out: num(r.money_out), balance: num(r.balance) };
    setState((prev) => ({
      ready: true, error: err?.message ?? null, ver: prev.ver + 1,
      cats: (c.data ?? []) as Cat[],
      accounts: (a.data ?? []).map((x) => ({ ...x, opening: num(x.opening) })) as Account[],
      balances,
      settings: { daily_limit: st.data?.daily_limit != null ? num(st.data.daily_limit) : null, alert_pct: st.data?.alert_pct ?? 80 },
      catBudgets: Object.fromEntries((cb.data ?? []).map((x) => [x.category, num(x.amount)])),
      schedules: (sc.data ?? []).map((x) => ({ ...x, amount: num(x.amount) })) as Schedule[],
      loans: (l.data ?? []).map((x) => ({ ...x, amount: num(x.amount) })) as Loan[],
      payments: (p.data ?? []).map((x) => ({ ...x, amount: num(x.amount) })) as LoanPayment[],
      savings: (sv.data ?? []).map((x) => ({ ...x, target: num(x.target), saved: num(x.saved) })),
      unlinked: (ue.count ?? 0) + (ui.count ?? 0),
    }));
  }, []);

  useOnChange("money", reload);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    reload();
  }, [reload]);

  const value = useMemo<Money>(() => {
    const catOf = (kind: CatKind, name: string | null) => state.cats.find((c) => c.kind === kind && !c.parent_id && c.name === name);
    return {
      ...state, reload, catOf,
      catLabel: (kind, name, sub) => {
        if (!name) return t("Transfer");
        const c = catOf(kind, name);
        const main = c?.label ?? t(DEFAULT_LABEL[kind][name] ?? name);
        if (!sub) return main;
        const sc = state.cats.find((x) => x.parent_id === c?.id && x.name === sub);
        return `${main} › ${sc?.label ?? sub}`;
      },
      catEmoji: (kind, name) => catOf(kind, name)?.emoji ?? (kind === "income" ? "💰" : "📦"),
      catColor: (kind, name) => catOf(kind, name)?.color ?? "#868e96",
      account: (id) => state.accounts.find((a) => a.id === id),
    };
  }, [state, reload]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Load expenses, incomes and transfers between two dates as one list (newest first). */
export async function loadTx(from: string, to: string): Promise<Tx[]> {
  const s = createClient();
  const [e, i, tr] = await Promise.all([
    s.from("expenses").select("id,spent_on,spent_at,amount,category,subcategory,account_id,method,note,receipt,schedule_id").gte("spent_on", from).lte("spent_on", to).limit(5000),
    s.from("incomes").select("id,received_on,received_at,amount,source,subcategory,account_id,method,note,receipt,schedule_id").gte("received_on", from).lte("received_on", to).limit(5000),
    s.from("money_transfers").select("id,moved_on,moved_at,amount,from_account,to_account,note").gte("moved_on", from).lte("moved_on", to).limit(5000),
  ]);
  const out: Tx[] = [
    ...(e.data ?? []).map((x) => ({ id: x.id, type: "expense" as const, date: x.spent_on, time: x.spent_at?.slice(0, 5) ?? null, amount: num(x.amount), category: x.category, subcategory: x.subcategory, account_id: x.account_id, to_account: null, method: x.method, note: x.note, receipt: x.receipt, schedule_id: x.schedule_id })),
    ...(i.data ?? []).map((x) => ({ id: x.id, type: "income" as const, date: x.received_on, time: x.received_at?.slice(0, 5) ?? null, amount: num(x.amount), category: x.source, subcategory: x.subcategory, account_id: x.account_id, to_account: null, method: x.method, note: x.note, receipt: x.receipt, schedule_id: x.schedule_id })),
    ...(tr.data ?? []).map((x) => ({ id: x.id, type: "transfer" as const, date: x.moved_on, time: x.moved_at?.slice(0, 5) ?? null, amount: num(x.amount), category: null, subcategory: null, account_id: x.from_account, to_account: x.to_account, method: null, note: x.note, receipt: null, schedule_id: null })),
  ];
  return out.sort((a, b) => b.date.localeCompare(a.date) || (b.time ?? "").localeCompare(a.time ?? ""));
}

/** Save one entry (new or changed). Expense / income / transfer each live in their own table. */
export async function saveTx(tx: Omit<Tx, "id"> & { id?: string; client_id?: string }) {
  const s = createClient();
  if (tx.type === "transfer") {
    const row = { from_account: tx.account_id, to_account: tx.to_account, amount: tx.amount, moved_on: tx.date, moved_at: tx.time, note: tx.note };
    return tx.id ? s.from("money_transfers").update(row).eq("id", tx.id)
      : s.from("money_transfers").upsert({ ...row, client_id: tx.client_id }, { onConflict: "user_id,client_id", ignoreDuplicates: true });
  }
  if (tx.type === "expense") {
    const row = { spent_on: tx.date, spent_at: tx.time, amount: tx.amount, category: tx.category, subcategory: tx.subcategory, account_id: tx.account_id, method: tx.method, note: tx.note, receipt: tx.receipt };
    return tx.id ? s.from("expenses").update(row).eq("id", tx.id)
      : s.from("expenses").upsert({ ...row, client_id: tx.client_id }, { onConflict: "user_id,client_id", ignoreDuplicates: true });
  }
  const row = { received_on: tx.date, received_at: tx.time, amount: tx.amount, source: tx.category, subcategory: tx.subcategory, account_id: tx.account_id, method: tx.method, note: tx.note, receipt: tx.receipt };
  return tx.id ? s.from("incomes").update(row).eq("id", tx.id)
    : s.from("incomes").upsert({ ...row, client_id: tx.client_id }, { onConflict: "user_id,client_id", ignoreDuplicates: true });
}

export const TX_TABLE = { expense: "expenses", income: "incomes", transfer: "money_transfers" } as const;
