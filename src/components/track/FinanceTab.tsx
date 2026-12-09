"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { todayISO, toISODate } from "@/lib/dates";
import { CATEGORY_COLORS, inr } from "@/lib/money";
import { CategorySheet, ExpenseSearch, ExpenseSheet, IncomeSheet, SavingSheet, allCategories, emojiFor,
  type Expense, type Income, type MyCategory, type Saving } from "./MoneySheets";
import { useToast } from "@/components/Toast";
import { useConfirm } from "@/components/Confirm";
import { Card, EmptyState, ProgressBar } from "@/components/ui";
import Icon from "@/components/Icon";
import CountUp from "@/components/CountUp";
import { locale, t } from "@/lib/t";


function monthBounds(month: string) {
  const [y, m] = month.split("-").map(Number);
  return { start: `${month}-01`, end: toISODate(new Date(y, m, 0)), label: new Date(y, m - 1, 1).toLocaleDateString(locale(), { month: "long", year: "numeric" }) };
}

export default function FinanceTab() {
  const [month, setMonth] = useState(() => todayISO().slice(0, 7));
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [budget, setBudget] = useState(0);
  const [budgetDraft, setBudgetDraft] = useState("");
  const [savings, setSavings] = useState<Saving[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [mine, setMine] = useState<MyCategory[]>([]);
  const [sheet, setSheet] = useState<null | "cats" | "search" | "income" | { exp: Expense } | { inc: Income } | { sav: Saving }>(null);

  const [amount, setAmount] = useState("");
  const [details, setDetails] = useState(false);
  const toast = useToast();
  const confirm = useConfirm();
  const [note, setNote] = useState("");
  const [spentOn, setSpentOn] = useState(todayISO);

  const [sTitle, setSTitle] = useState("");
  const [sTarget, setSTarget] = useState("");
  const [addTo, setAddTo] = useState<Record<string, string>>({});

  const { start, end, label } = monthBounds(month);

  const load = useCallback(async () => {
    const supabase = createClient();
    const [e, b, s, inc, cats] = await Promise.all([
      supabase.from("expenses").select("id,spent_on,amount,category,note").gte("spent_on", start).lte("spent_on", end).order("spent_on", { ascending: false }).order("created_at", { ascending: false }),
      supabase.from("budgets").select("amount").eq("month", start).maybeSingle(),
      supabase.from("savings_goals").select("id,title,target,saved").order("created_at"),
      supabase.from("incomes").select("id,received_on,amount,source,note").gte("received_on", start).lte("received_on", end).order("received_on", { ascending: false }),
      supabase.from("expense_categories").select("id,name,emoji").order("created_at"),
    ]);
    const err = e.error ?? b.error ?? s.error ?? inc.error ?? cats.error;
    setIncomes((inc.data ?? []).map((x) => ({ ...x, amount: Number(x.amount) })));
    setMine(cats.data ?? []);
    if (err) setError(err.message);
    setExpenses((e.data ?? []).map((x) => ({ ...x, amount: Number(x.amount) })));
    const bud = Number(b.data?.amount ?? 0);
    setBudget(bud);
    setBudgetDraft(bud ? String(bud) : "");
    setSavings((s.data ?? []).map((x) => ({ ...x, target: Number(x.target), saved: Number(x.saved) })));
  }, [start, end]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data load on month change
    load();
  }, [load]);

  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const income = incomes.reduce((s, e) => s + e.amount, 0);
  const byCategory = useMemo(() => {
    const m = new Map<string, number>();
    expenses.forEach((e) => m.set(e.category, (m.get(e.category) ?? 0) + e.amount));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [expenses]);

  async function addExpense(category: string) {
    const amt = Number(amount);
    if (!(amt > 0)) return;
    const { error } = await createClient().from("expenses").insert({ amount: amt, category, note: note.trim() || null, spent_on: spentOn });
    if (error) return setError(error.message);
    toast(t("Added {x} · {c}", { x: inr(amt), c: t(category) }));
    setAmount("");
    setNote("");
    if (spentOn.slice(0, 7) !== month) setMonth(spentOn.slice(0, 7));
    else load();
  }

  /** Delete a row, then offer Undo (puts the same row back). */
  async function removeRow<T extends { id: string }>(table: string, row: T, msg: string) {
    await createClient().from(table).delete().eq("id", row.id);
    load();
    toast(msg, "success", { label: t("Undo"), run: async () => { await createClient().from(table).insert(row); load(); } });
  }

  async function deleteExpense(e: Expense, ask = true) {
    if (ask && !(await confirm({ title: t("Delete this expense?"), text: `${e.note || t(e.category)} · ${inr(e.amount)}` }))) return;
    setExpenses((p) => p.filter((x) => x.id !== e.id));
    removeRow("expenses", e, t("Expense deleted"));
  }

  async function saveExpense(id: string, patch: Partial<Expense>) {
    const { error } = await createClient().from("expenses").update(patch).eq("id", id);
    if (error) return setError(error.message);
    load();
  }

  async function saveIncome(id: string | null, row: Omit<Income, "id">) {
    const supabase = createClient();
    const { error } = id ? await supabase.from("incomes").update(row).eq("id", id) : await supabase.from("incomes").insert(row);
    if (error) return setError(error.message);
    if (!id) toast(t("Income added"));
    if (row.received_on.slice(0, 7) !== month) setMonth(row.received_on.slice(0, 7));
    else load();
  }

  async function saveSaving(id: string, patch: Partial<Saving>) {
    await createClient().from("savings_goals").update(patch).eq("id", id);
    load();
  }

  async function saveBudget() {
    const amt = Math.max(0, Number(budgetDraft) || 0);
    setBudget(amt);
    const { error } = await createClient().from("budgets").upsert({ month: start, amount: amt }, { onConflict: "user_id,month" });
    if (error) setError(error.message);
  }

  async function addSaving(ev: React.FormEvent) {
    ev.preventDefault();
    const tgt = Number(sTarget);
    if (!sTitle.trim() || !(tgt > 0)) return;
    const { error } = await createClient().from("savings_goals").insert({ title: sTitle.trim(), target: tgt });
    if (error) return setError(error.message);
    setSTitle("");
    setSTarget("");
    load();
  }

  async function addToSaving(g: Saving) {
    const add = Number(addTo[g.id]);
    if (!add) return;
    const saved = Math.max(0, g.saved + add);
    setSavings((p) => p.map((x) => (x.id === g.id ? { ...x, saved } : x)));
    setAddTo((p) => ({ ...p, [g.id]: "" }));
    await createClient().from("savings_goals").update({ saved }).eq("id", g.id);
  }

  async function deleteSaving(g: Saving) {
    if (!(await confirm({ title: t("Delete this savings goal?"), text: g.title }))) return;
    setSavings((p) => p.filter((x) => x.id !== g.id));
    removeRow("savings_goals", g, t("Savings goal deleted"));
  }

  function shiftMonth(n: number) {
    const [y, m] = month.split("-").map(Number);
    setMonth(toISODate(new Date(y, m - 1 + n, 1)).slice(0, 7));
  }

  const left = budget - total;
  const input = "h-12 rounded-xl border border-line bg-surface px-3 outline-none focus:border-brand";

  return (
    <div className="flex flex-col gap-3">
      {error && <p role="alert" className="text-sm text-bad">{error}</p>}

      <section className="rounded-[28px] p-5 text-white bg-gradient-to-br from-hero-a to-hero-b shadow-card flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <button onClick={() => shiftMonth(-1)} aria-label={t("Previous month")} className="tap size-12 rounded-full bg-white/15 grid place-items-center text-lg font-bold">‹</button>
          <span className="font-bold">{label}</span>
          <button onClick={() => shiftMonth(1)} aria-label={t("Next month")} className="tap size-12 rounded-full bg-white/15 grid place-items-center text-lg font-bold">›</button>
        </div>
        <div>
          <p className="text-sm text-white/85 font-medium">{t("Spent this month")}</p>
          <p className="text-4xl font-extrabold tracking-tight"><CountUp value={total} format={inr} /></p>
        </div>
        {income > 0 && (
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-2xl bg-white/15 px-3 py-2"><p className="text-xs text-white/85">{t("Income")}</p><p className="font-extrabold">{inr(income)}</p></div>
            <div className="rounded-2xl bg-white/15 px-3 py-2"><p className="text-xs text-white/85">{income - total < 0 ? t("Overspent") : t("Left")}</p><p className="font-extrabold">{inr(Math.abs(income - total))}</p></div>
          </div>
        )}
        {budget > 0 && (
          <>
            <div className="h-2.5 rounded-full bg-white/25 overflow-hidden" role="progressbar" aria-label={t("Budget used")} aria-valuenow={Math.round((total / budget) * 100)} aria-valuemin={0} aria-valuemax={100}>
              <div className={`h-full rounded-full ${total > budget ? "bg-[#ffb4a8]" : "bg-white"}`} style={{ width: `${Math.min(100, (total / budget) * 100)}%` }} />
            </div>
            <p className="text-sm font-semibold">
              {left < 0 ? t("{x} over budget", { x: inr(-left) }) : t("{x} left this month", { x: inr(left) })} · {t("Budget")} {inr(budget)}
            </p>
          </>
        )}
      </section>

      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => setSheet("income")} className="tap h-12 rounded-2xl bg-surface shadow-card font-bold text-sm flex items-center justify-center gap-2"><Icon name="coins" size={18} className="text-good" />{t("Add income")}</button>
        <button onClick={() => setSheet("search")} className="tap h-12 rounded-2xl bg-surface shadow-card font-bold text-sm flex items-center justify-center gap-2"><Icon name="search" size={18} className="text-brand" />{t("Search")}</button>
      </div>

      {sheet === "cats" && <CategorySheet mine={mine} onClose={() => setSheet(null)} onChange={load} />}
      {sheet === "search" && <ExpenseSearch mine={mine} onClose={() => setSheet(null)} />}
      {sheet === "income" && <IncomeSheet onClose={() => setSheet(null)} onSave={(row) => saveIncome(null, row)} />}
      {sheet && typeof sheet === "object" && "exp" in sheet && (
        <ExpenseSheet exp={sheet.exp} mine={mine} onClose={() => setSheet(null)} onSave={(p) => saveExpense(sheet.exp.id, p)} onDelete={() => deleteExpense(sheet.exp, false)} />
      )}
      {sheet && typeof sheet === "object" && "inc" in sheet && (
        <IncomeSheet inc={sheet.inc} onClose={() => setSheet(null)} onSave={(row) => saveIncome(sheet.inc.id, row)}
          onDelete={() => { setIncomes((p) => p.filter((x) => x.id !== sheet.inc.id)); removeRow("incomes", sheet.inc, t("Income deleted")); }} />
      )}
      {sheet && typeof sheet === "object" && "sav" in sheet && <SavingSheet g={sheet.sav} onClose={() => setSheet(null)} onSave={(p) => saveSaving(sheet.sav.id, p)} />}

      <Card>
        <h2 className="card-title mb-1">{t("Add expense")}</h2>
        <p className="text-sm text-muted mb-3">{t("Type the amount, then tap a category.")}</p>
        <form onSubmit={(e) => { e.preventDefault(); }} className="flex flex-col gap-3">
          <label className="flex items-center gap-2 h-16 rounded-2xl border-2 border-line bg-surface focus-within:border-brand px-4">
            <span className="text-2xl font-extrabold text-muted">₹</span>
            <input type="number" inputMode="decimal" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)}
              placeholder="0" aria-label={t("Amount (₹)")} className="flex-1 min-w-0 w-full h-full bg-transparent outline-none text-2xl font-extrabold" />
          </label>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2" role="group" aria-label={t("Category")}>
            {allCategories(mine).map((c) => (
              <button key={c} type="button" disabled={!(Number(amount) > 0)} onClick={() => addExpense(c)}
                className="tap min-h-[4.5rem] rounded-2xl bg-segment hover:bg-brand-soft flex flex-col items-center justify-center gap-0.5 px-1 text-[0.68rem] leading-tight text-center font-semibold [overflow-wrap:anywhere] disabled:opacity-45 active:scale-95 transition-transform">
                <span className="text-xl" aria-hidden="true">{emojiFor(c, mine)}</span>{t(c)}
              </button>
            ))}
            <button type="button" onClick={() => setSheet("cats")}
              className="tap min-h-[4.5rem] rounded-2xl border-2 border-dashed border-line text-brand flex flex-col items-center justify-center gap-0.5 px-1 text-[0.68rem] leading-tight text-center font-bold">
              <span className="text-xl" aria-hidden="true">＋</span>{t("My categories")}
            </button>
          </div>
          {details ? (
            <div className="grid grid-cols-2 gap-2.5">
              <label className="flex flex-col gap-1 text-sm font-semibold">{t("Date")}
                <input type="date" value={spentOn} onChange={(e) => setSpentOn(e.target.value || todayISO())} className={input} />
              </label>
              <label className="flex flex-col gap-1 text-sm font-semibold">{t("Note")}
                <input value={note} maxLength={120} onChange={(e) => setNote(e.target.value)} placeholder={t("Optional")} className={input} />
              </label>
            </div>
          ) : (
            <button type="button" onClick={() => setDetails(true)} className="text-sm text-brand font-semibold self-start min-h-12">{t("+ Add note or change date")}</button>
          )}
        </form>
      </Card>

      <Card>
        <h2 className="card-title mb-1">{t("Expenses")}</h2>
        {expenses.length === 0 ? <EmptyState icon="wallet" title={t("No expenses this month.")} text={t("Type the amount, then tap a category.")} /> : (
          <ul>
            {expenses.map((e) => (
              <li key={e.id} className="flex items-center gap-3 py-2.5 border-b border-line last:border-b-0">
                <button onClick={() => setSheet({ exp: e })} aria-label={t("Edit {x}", { x: e.note || t(e.category) })} className="flex-1 min-w-0 flex items-center gap-3 text-left min-h-12">
                  <span className="size-12 rounded-2xl bg-segment grid place-items-center text-xl shrink-0" aria-hidden="true">{emojiFor(e.category, mine)}</span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-semibold truncate">{e.note || t(e.category)}</span>
                    <span className="block text-xs text-muted">{t(e.category)} · {e.spent_on.slice(8)}/{e.spent_on.slice(5, 7)}</span>
                  </span>
                  <span className="font-bold">{inr(e.amount)}</span>
                </button>
                <button onClick={() => deleteExpense(e)} aria-label={t("Delete {x}", { x: e.note || t(e.category) })} className="tap size-12 rounded-full grid place-items-center text-faint hover:text-bad hover:bg-bad-soft">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {incomes.length > 0 && (
        <Card>
          <div className="flex justify-between items-baseline mb-1"><h2 className="card-title">{t("Income")}</h2><span className="font-bold text-good">{inr(income)}</span></div>
          <ul>
            {incomes.map((x) => (
              <li key={x.id}>
                <button onClick={() => setSheet({ inc: x })} className="tap w-full flex items-center gap-3 py-2.5 border-b border-line text-left min-h-14">
                  <span className="size-12 rounded-2xl bg-good-soft text-good grid place-items-center shrink-0" aria-hidden="true"><Icon name="coins" size={20} /></span>
                  <span className="flex-1 min-w-0"><span className="block font-semibold truncate">{t(x.source)}{x.note ? ` · ${x.note}` : ""}</span>
                    <span className="block text-xs text-muted">{x.received_on.slice(8)}/{x.received_on.slice(5, 7)}</span></span>
                  <span className="font-bold text-good">+{inr(x.amount)}</span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card className="flex flex-col gap-3">
        <h2 className="card-title">{t("Where it went")}</h2>
        {byCategory.length === 0 && <p className="text-sm text-muted">{t("No expenses this month.")}</p>}
        {byCategory.length > 0 && (
          <>
            <div className="h-3.5 rounded-full overflow-hidden flex" aria-hidden="true">
              {byCategory.map(([c, v]) => <div key={c} style={{ width: `${(v / total) * 100}%`, background: CATEGORY_COLORS[c] ?? "#77768a" }} />)}
            </div>
            <ul className="grid grid-cols-2 gap-2 text-sm">
              {byCategory.map(([c, v]) => (
                <li key={c} className="flex items-center gap-2">
                  <span className="size-2.5 rounded-sm shrink-0" style={{ background: CATEGORY_COLORS[c] ?? "#77768a" }} />
                  {t(c)} {inr(v)}
                </li>
              ))}
            </ul>
          </>
        )}
        <div className="flex flex-wrap gap-2 items-end pt-1">
          <label className="flex-1 min-w-[10rem] flex flex-col gap-1 text-sm font-semibold">{t("Monthly budget (₹)")}
            <input type="number" inputMode="decimal" min="0" value={budgetDraft} onChange={(e) => setBudgetDraft(e.target.value)} placeholder={t("e.g. 20000")} className={input} />
          </label>
          <button onClick={saveBudget} className="tap h-12 px-4 rounded-xl bg-segment font-bold">{t("Save")}</button>
        </div>
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="card-title">{t("Savings goals")}</h2>
        {savings.map((g) => (
          <div key={g.id} className="flex flex-col gap-2 pb-3 border-b border-line last:border-b-0">
            <div className="flex justify-between gap-2 text-sm">
              <button onClick={() => setSheet({ sav: g })} className="font-semibold text-left underline decoration-dotted decoration-faint underline-offset-4 min-h-8">{g.title}</button>
              <span className="text-muted shrink-0">{t("{a} of {b}", { a: inr(g.saved), b: inr(g.target) })}</span>
            </div>
            <ProgressBar value={(g.saved / g.target) * 100} label={g.title} color={g.saved >= g.target ? "bg-good" : "bg-streak"} />
            <div className="flex flex-wrap gap-2">
              <input type="number" inputMode="decimal" placeholder={t("Add ₹")} value={addTo[g.id] ?? ""} aria-label={`${t("Add ₹")} · ${g.title}`}
                onChange={(e) => setAddTo((p) => ({ ...p, [g.id]: e.target.value }))} className={`${input} w-28`} />
              <button onClick={() => addToSaving(g)} className="tap h-12 px-4 rounded-xl bg-brand-soft text-brand font-bold">{t("Add")}</button>
              <button onClick={() => deleteSaving(g)} className="h-12 px-3 ml-auto text-sm text-bad font-semibold">{t("Delete")}</button>
            </div>
          </div>
        ))}
        <form onSubmit={addSaving} className="flex gap-2 flex-wrap">
          <input value={sTitle} onChange={(e) => setSTitle(e.target.value)} placeholder={t("New goal, e.g. Emergency fund")} maxLength={120} aria-label={t("Savings goal name")} className={`${input} flex-1 min-w-40`} />
          <input type="number" inputMode="decimal" min="1" value={sTarget} onChange={(e) => setSTarget(e.target.value)} placeholder={t("Target ₹")} aria-label={t("Target amount")} className={`${input} w-28`} />
          <button className="h-12 px-4 rounded-xl bg-brand text-white font-bold">{t("Add")}</button>
        </form>
      </Card>
    </div>
  );
}
