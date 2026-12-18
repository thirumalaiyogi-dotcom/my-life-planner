"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useMoney } from "@/hooks/useMoney";
import { EVERY, inr, inr2, parseAmount, type CatKind, type Every, type Loan, type Schedule } from "@/lib/money";
import { todayISO } from "@/lib/dates";
import Sheet, { Pills, field, labelCls } from "@/components/Sheet";
import { Card, EmptyState, ProgressBar, Segmented, SectionTitle, SwitchRow } from "@/components/ui";
import { useConfirm } from "@/components/Confirm";
import { useToast } from "@/components/Toast";
import { SavingSheet, type Saving } from "@/components/track/MoneySheets";
import { AccountPills } from "./TxSheet";
import { payBill } from "./OverviewTab";
import { locale, t } from "@/lib/t";

const short = (iso: string) => new Date(iso + "T00:00").toLocaleDateString(locale(), { day: "numeric", month: "short", year: "2-digit" });
const btn = "tap min-h-12 px-4 rounded-2xl font-bold";

/* ───────── Budgets ───────── */
function Budgets() {
  const m = useMoney();
  const toast = useToast();
  const month = todayISO().slice(0, 7);
  const [monthB, setMonthB] = useState("");
  const [daily, setDaily] = useState(m.settings.daily_limit ? String(m.settings.daily_limit) : "");
  const [alert, setAlert] = useState(m.settings.alert_pct);
  const [cats, setCats] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(m.catBudgets).map(([k, v]) => [k, String(v)])));
  const [spent, setSpent] = useState<Record<string, number>>({});
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    const db = createClient();
    const [y, mo] = month.split("-").map(Number);
    Promise.all([
      db.from("budgets").select("amount").eq("month", `${month}-01`).maybeSingle(),
      db.from("expenses").select("amount,category").gte("spent_on", `${month}-01`).lte("spent_on", `${month}-${new Date(y, mo, 0).getDate()}`),
    ]).then(([b, e]) => {
      setMonthB(b.data?.amount ? String(Number(b.data.amount)) : "");
      const s: Record<string, number> = {};
      for (const r of e.data ?? []) s[r.category] = (s[r.category] ?? 0) + Number(r.amount);
      setSpent(s);
    });
  }, [month, m.ver]);

  async function save() {
    const db = createClient();
    const mb = monthB.trim() ? parseAmount(monthB) : 0;
    const dl = daily.trim() ? parseAmount(daily) : null;
    if (mb === null || (daily.trim() && dl === null)) return toast(t("Enter an amount above ₹0."), "info");
    const ops: PromiseLike<{ error: { message: string } | null }>[] = [
      db.from("budgets").upsert({ month: `${month}-01`, amount: mb }, { onConflict: "user_id,month" }),
      db.from("money_settings").update({ daily_limit: dl, alert_pct: alert }).not("user_id", "is", null),
    ];
    for (const c of m.cats.filter((x) => x.kind === "expense" && !x.parent_id)) {
      const v = (cats[c.name] ?? "").trim();
      const amt = v ? parseAmount(v) : null;
      if (amt) ops.push(db.from("money_category_budgets").upsert({ category: c.name, amount: amt }, { onConflict: "user_id,category" }));
      else if (m.catBudgets[c.name]) ops.push(db.from("money_category_budgets").delete().eq("category", c.name));
    }
    const res = await Promise.all(ops);
    const err = res.find((r) => r.error)?.error;
    if (err) return toast(err.message, "info");
    toast(t("Budgets saved"));
    m.reload();
  }

  const expCats = m.cats.filter((x) => x.kind === "expense" && !x.parent_id);
  const listed = showAll ? expCats : expCats.filter((c) => cats[c.name] || spent[c.name]).slice(0, 6);
  const num = "h-12 w-24 shrink-0 rounded-xl border border-line bg-surface px-3 text-right tabular-nums outline-none focus:border-brand";

  return (
    <Card className="flex flex-col gap-3">
      <SectionTitle title={t("Budgets")} />
      <label className="flex items-center gap-3 justify-between font-semibold">{t("This month's budget")}
        <input type="number" inputMode="decimal" min="0" value={monthB} onChange={(e) => setMonthB(e.target.value)} placeholder="₹" className={num} />
      </label>
      <label className="flex items-center gap-3 justify-between font-semibold">{t("Daily spending limit")}
        <input type="number" inputMode="decimal" min="0" value={daily} onChange={(e) => setDaily(e.target.value)} placeholder={t("None")} className={num} />
      </label>
      <div className={labelCls}>{t("Warn me when this much is used")}
        <Pills value={alert} onChange={setAlert} label={t("Warn me when this much is used")} options={[[70, "70%"], [80, "80%"], [90, "90%"], [100, "100%"]]} />
      </div>
      <h3 className="text-sm font-bold text-muted pt-1">{t("Per category (every month)")}</h3>
      <ul className="flex flex-col">
        {listed.map((c) => {
          const b = Number(cats[c.name]) || 0, s = spent[c.name] ?? 0;
          return (
            <li key={c.id} className="py-2 border-b border-line last:border-b-0 flex flex-col gap-1.5">
              <label className="flex items-center gap-3 justify-between">
                <span className="min-w-0"><span className="block font-semibold truncate">{c.emoji} {m.catLabel("expense", c.name)}</span>
                  <span className="block text-xs text-muted tabular-nums">{t("Spent {x}", { x: inr(s) })}{b ? ` · ${s > b ? t("{x} over", { x: inr(s - b) }) : t("{x} left", { x: inr(b - s) })}` : ""}</span></span>
                <input type="number" inputMode="decimal" min="0" value={cats[c.name] ?? ""} onChange={(e) => setCats((p) => ({ ...p, [c.name]: e.target.value }))}
                  placeholder="₹" aria-label={t("Budget for {c}", { c: m.catLabel("expense", c.name) })} className={num} />
              </label>
              {b > 0 && <ProgressBar value={(s / b) * 100} label={m.catLabel("expense", c.name)} color={s > b ? "bg-bad" : (s / b) * 100 >= alert ? "bg-streak" : "bg-good"} />}
            </li>
          );
        })}
      </ul>
      {!showAll && <button onClick={() => setShowAll(true)} className="self-start text-sm font-bold underline underline-offset-4 min-h-11">{t("Set for more categories")} ▾</button>}
      <button onClick={save} className={`${btn} bg-brand`}>{t("Save budgets")}</button>
    </Card>
  );
}

/* ───────── Recurring entries & bills ───────── */
function ScheduleSheet({ s, onClose }: { s?: Schedule; onClose: () => void }) {
  const m = useMoney();
  const confirm = useConfirm();
  const [title, setTitle] = useState(s?.title ?? "");
  const [kind, setKind] = useState<CatKind>(s?.kind ?? "expense");
  const [amount, setAmount] = useState(s ? String(s.amount) : "");
  const [cat, setCat] = useState(s?.category ?? "");
  const [acc, setAcc] = useState<string | null>(s?.account_id ?? m.accounts.find((a) => !a.archived)?.id ?? null);
  const [every, setEvery] = useState<Every>(s?.every ?? "monthly");
  const [next, setNext] = useState(s?.next_on ?? todayISO());
  const [end, setEnd] = useState(s?.end_on ?? "");
  const [auto, setAuto] = useState(s?.auto ?? false);
  const [err, setErr] = useState("");
  const cats = m.cats.filter((c) => c.kind === kind && !c.parent_id);

  async function save() {
    const amt = parseAmount(amount);
    if (!title.trim()) return setErr(t("Give it a name."));
    if (!amt) return setErr(t("Enter an amount above ₹0."));
    if (!cat) return setErr(t("Choose a category."));
    if (end && end < next) return setErr(t("End date must be after the first date."));
    const row = { title: title.trim(), kind, amount: amt, category: cat, account_id: acc, every, next_on: next, end_on: end || null, auto, active: true };
    const db = createClient().from("money_schedules");
    const { error } = s ? await db.update(row).eq("id", s.id) : await db.insert(row);
    if (error) return setErr(error.message);
    m.reload(); onClose();
  }
  async function remove() {
    if (!s || !(await confirm({ title: t("Delete this repeating entry?"), text: t("Entries already added stay."), danger: true }))) return;
    await createClient().from("money_schedules").delete().eq("id", s.id);
    m.reload(); onClose();
  }

  return (
    <Sheet open title={s ? t("Edit repeating entry") : t("New bill or repeating entry")} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <Segmented label={t("Type")} value={kind} onChange={(v) => { setKind(v); setCat(""); }} options={[["expense", t("Expense")], ["income", t("Income")]]} />
        <label className={labelCls}>{t("Name")}<input value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} placeholder={t("e.g. EB bill, Rent, Salary")} className={field} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className={labelCls}>{t("Amount (₹)")}<input type="number" inputMode="decimal" min="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className={field} /></label>
          <label className={labelCls}>{t("Category")}
            <select value={cat} onChange={(e) => setCat(e.target.value)} className={field}>
              <option value="">—</option>
              {cats.map((c) => <option key={c.id} value={c.name}>{c.emoji} {m.catLabel(kind, c.name)}</option>)}
            </select>
          </label>
        </div>
        <div className={labelCls}>{t("Repeats")}<Pills value={every} onChange={setEvery} label={t("Repeats")} options={EVERY.map(([k, l]) => [k, t(l)])} /></div>
        <div className="grid grid-cols-2 gap-3">
          <label className={labelCls}>{s ? t("Next date") : t("First date")}<input type="date" value={next} onChange={(e) => setNext(e.target.value || next)} className={field} /></label>
          <label className={labelCls}>{t("Ends (optional)")}<input type="date" value={end} min={next} onChange={(e) => setEnd(e.target.value)} className={field} /></label>
        </div>
        <div className={labelCls}>{kind === "income" ? t("Received in") : t("Paid from")}<AccountPills value={acc} onChange={setAcc} label={t("Account")} /></div>
        <SwitchRow on={auto} onChange={setAuto} label={<span>{t("Add automatically")}<span className="block text-xs text-muted font-normal">{auto ? t("Added on its date, no tap needed (e.g. salary, SIP).") : t("Shown as a bill: you tap Paid when you pay it.")}</span></span>} />
        {err && <p role="alert" className="text-sm text-bad font-semibold">{err}</p>}
        <div className={`grid gap-2 ${s ? "grid-cols-[auto_1fr]" : ""}`}>
          {s && <button onClick={remove} className={`${btn} bg-bad-soft text-bad`}>{t("Delete")}</button>}
          <button onClick={save} className={`${btn} bg-brand`}>{t("Save")}</button>
        </div>
      </div>
    </Sheet>
  );
}

function Recurring() {
  const m = useMoney();
  const toast = useToast();
  const [open, setOpen] = useState<null | "new" | Schedule>(null);
  const today = todayISO();
  const list = m.schedules.filter((s) => s.active);
  const overdue = list.filter((s) => !s.auto && s.next_on < today);
  const rest = list.filter((s) => !overdue.includes(s));
  const ended = m.schedules.filter((s) => !s.active);
  const row = (s: Schedule) => {
    const late = s.next_on < today && !s.auto;
    return (
      <li key={s.id} className="flex items-center gap-2 py-2 border-b border-line last:border-b-0">
        <button onClick={() => setOpen(s)} className="tap flex-1 min-w-0 flex items-center gap-3 text-left min-h-12">
          <span className="size-10 rounded-2xl bg-mustard/60 ring-2 ring-[color:var(--outline)] grid place-items-center text-lg shrink-0" aria-hidden="true">{m.catEmoji(s.kind, s.category)}</span>
          <span className="min-w-0">
            <span className="block font-semibold truncate">{s.title}</span><span className={`block text-sm font-bold tabular-nums ${s.kind === "income" ? "text-good-ink" : ""}`}>{inr2(s.amount)}</span>
            <span className={`block text-xs ${late ? "text-bad font-semibold" : "text-muted"}`}>
              {s.active ? (late ? t("Overdue · {d}", { d: short(s.next_on) }) : `${t("Next")} ${short(s.next_on)}`) : t("Ended")} · {t(EVERY.find(([k]) => k === s.every)?.[1] ?? "")}{s.auto ? ` · ${t("Auto")}` : ""}
            </span>
          </span>
        </button>
        {s.active && !s.auto && (
          <button onClick={async () => { const e = await payBill(s); if (e) toast(e, "info"); else { toast(t("{x} marked paid", { x: s.title })); m.reload(); } }}
            className="tap min-h-11 px-2.5 rounded-xl bg-mustard text-[#111] ring-2 ring-[color:var(--outline)] text-[13px] font-bold shrink-0">{s.kind === "income" ? t("Got it") : t("Paid")}</button>
        )}
      </li>
    );
  };
  return (
    <Card className="flex flex-col gap-2">
      <SectionTitle title={t("Bills & repeating")} action={<button onClick={() => setOpen("new")} className="text-sm font-bold underline underline-offset-4 min-h-11 px-1">＋ {t("Add")}</button>} />
      {list.length === 0 && ended.length === 0 ? (
        <EmptyState icon="calendar" title={t("No bills yet.")} text={t("Add rent, EB bill, EMI or salary once. We remind you, or add it for you.")} />
      ) : (
        <>
          {overdue.length > 0 && <><h3 className="text-xs font-bold text-bad uppercase tracking-wide">{t("Overdue")}</h3><ul>{overdue.map(row)}</ul></>}
          {rest.length > 0 && <><h3 className="text-xs font-bold text-muted uppercase tracking-wide">{t("Upcoming")}</h3><ul>{rest.map(row)}</ul></>}
          {ended.length > 0 && <details><summary className="text-sm text-muted font-semibold min-h-11 flex items-center cursor-pointer">{t("Ended ({n})", { n: ended.length })}</summary><ul>{ended.map(row)}</ul></details>}
        </>
      )}
      {open && <ScheduleSheet s={open === "new" ? undefined : open} onClose={() => setOpen(null)} />}
    </Card>
  );
}

/* ───────── Lend & borrow ───────── */
function LoanSheet({ loan, onClose }: { loan?: Loan; onClose: () => void }) {
  const m = useMoney();
  const confirm = useConfirm();
  const paid = loan ? m.payments.filter((p) => p.loan_id === loan.id) : [];
  const left = loan ? Math.round((loan.amount - paid.reduce((a, p) => a + p.amount, 0)) * 100) / 100 : 0;
  const [person, setPerson] = useState(loan?.person ?? "");
  const [dir, setDir] = useState<Loan["direction"]>(loan?.direction ?? "lent");
  const [amount, setAmount] = useState(loan ? String(loan.amount) : "");
  const [given, setGiven] = useState(loan?.given_on ?? todayISO());
  const [due, setDue] = useState(loan?.due_on ?? "");
  const [acc, setAcc] = useState<string | null>(loan?.account_id ?? m.accounts.find((a) => !a.archived)?.id ?? null);
  const [note, setNote] = useState(loan?.note ?? "");
  const [pay, setPay] = useState("");
  const [payAcc, setPayAcc] = useState<string | null>(loan?.account_id ?? acc);
  const [err, setErr] = useState("");
  const db = () => createClient();

  async function save() {
    const amt = parseAmount(amount);
    if (!person.trim()) return setErr(t("Who is it with?"));
    if (!amt) return setErr(t("Enter an amount above ₹0."));
    if (loan && amt < loan.amount - left) return setErr(t("Amount can't be less than what is already paid back."));
    const row = { person: person.trim(), direction: dir, amount: amt, given_on: given, due_on: due || null, account_id: acc, note: note.trim() || null };
    const { error } = loan ? await db().from("money_loans").update(row).eq("id", loan.id) : await db().from("money_loans").insert(row);
    if (error) return setErr(error.message);
    m.reload(); onClose();
  }
  async function addPayment() {
    if (!loan) return;
    const amt = parseAmount(pay);
    if (!amt) return setErr(t("Enter an amount above ₹0."));
    if (amt > left + 0.001) return setErr(t("Only {x} is left.", { x: inr2(left) }));
    const { error } = await db().from("money_loan_payments").insert({ loan_id: loan.id, amount: amt, account_id: payAcc, paid_on: todayISO() });
    if (error) return setErr(error.message);
    if (Math.abs(amt - left) < 0.005) await db().from("money_loans").update({ closed: true }).eq("id", loan.id);
    setPay(""); setErr(""); m.reload(); onClose();
  }
  async function removePayment(id: string) {
    await db().from("money_loan_payments").delete().eq("id", id);
    if (loan?.closed) await db().from("money_loans").update({ closed: false }).eq("id", loan.id);
    m.reload(); onClose();
  }
  async function remove() {
    if (!loan || !(await confirm({ title: t("Delete this record?"), text: `${loan.person} · ${inr2(loan.amount)}`, danger: true }))) return;
    await db().from("money_loans").delete().eq("id", loan.id);
    m.reload(); onClose();
  }

  return (
    <Sheet open title={loan ? loan.person : t("Lend or borrow")} onClose={onClose}>
      <div className="flex flex-col gap-4">
        {loan && (
          <div className="rounded-2xl bg-field shadow-card p-4 flex flex-col gap-2">
            <div className="flex justify-between font-bold"><span>{loan.direction === "lent" ? t("They still owe you") : t("You still owe")}</span><span className="tabular-nums">{inr2(left)}</span></div>
            <ProgressBar value={((loan.amount - left) / loan.amount) * 100} label={t("Paid back")} color="bg-good" />
            {paid.length > 0 && (
              <ul className="text-sm">
                {paid.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-2 min-h-11">
                    <span className="text-muted">{short(p.paid_on)} · {m.account(p.account_id)?.name ?? ""}</span>
                    <span className="flex items-center gap-1"><b className="tabular-nums">{inr2(p.amount)}</b>
                      <button onClick={() => removePayment(p.id)} aria-label={t("Remove")} className="tap size-10 rounded-full text-faint hover:text-bad">×</button></span>
                  </li>
                ))}
              </ul>
            )}
            {left > 0 && (
              <div className="flex flex-col gap-2 pt-1">
                <AccountPills value={payAcc} onChange={setPayAcc} label={t("Account")} />
                <div className="flex gap-2">
                  <input type="number" inputMode="decimal" min="0.01" value={pay} onChange={(e) => setPay(e.target.value)} placeholder={inr(left)} aria-label={t("Amount paid back")} className={`${field} flex-1`} />
                  <button onClick={() => setPay(String(left))} className="tap h-12 px-3 rounded-xl bg-surface text-sm font-semibold">{t("All")}</button>
                  <button onClick={addPayment} className="tap h-12 px-4 rounded-xl bg-brand font-bold">{t("Add")}</button>
                </div>
              </div>
            )}
          </div>
        )}
        <Segmented label={t("Type")} value={dir} onChange={setDir} options={[["lent", t("I lent")], ["borrowed", t("I borrowed")]]} />
        <div className="grid grid-cols-2 gap-3">
          <label className={labelCls}>{t("Person")}<input value={person} maxLength={60} onChange={(e) => setPerson(e.target.value)} className={field} /></label>
          <label className={labelCls}>{t("Amount (₹)")}<input type="number" inputMode="decimal" min="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className={field} /></label>
          <label className={labelCls}>{t("Date")}<input type="date" value={given} onChange={(e) => setGiven(e.target.value || given)} className={field} /></label>
          <label className={labelCls}>{t("Due (optional)")}<input type="date" value={due} min={given} onChange={(e) => setDue(e.target.value)} className={field} /></label>
        </div>
        <div className={labelCls}>{dir === "lent" ? t("Paid from") : t("Received in")}<AccountPills value={acc} onChange={setAcc} label={t("Account")} /></div>
        <label className={labelCls}>{t("Note")}<input value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder={t("Optional")} className={field} /></label>
        {err && <p role="alert" className="text-sm text-bad font-semibold">{err}</p>}
        <div className={`grid gap-2 ${loan ? "grid-cols-[auto_1fr]" : ""}`}>
          {loan && <button onClick={remove} className={`${btn} bg-bad-soft text-bad`}>{t("Delete")}</button>}
          <button onClick={save} className={`${btn} bg-brand`}>{t("Save")}</button>
        </div>
      </div>
    </Sheet>
  );
}

function Loans() {
  const m = useMoney();
  const [open, setOpen] = useState<null | "new" | Loan>(null);
  const today = todayISO();
  const withLeft = m.loans.map((l) => ({ l, left: l.amount - m.payments.filter((p) => p.loan_id === l.id).reduce((a, p) => a + p.amount, 0) }));
  const openOnes = withLeft.filter((x) => !x.l.closed);
  const toGet = openOnes.filter((x) => x.l.direction === "lent").reduce((a, x) => a + x.left, 0);
  const toPay = openOnes.filter((x) => x.l.direction === "borrowed").reduce((a, x) => a + x.left, 0);
  const closed = withLeft.filter((x) => x.l.closed);
  const row = ({ l, left }: { l: Loan; left: number }) => (
    <li key={l.id}>
      <button onClick={() => setOpen(l)} className="tap w-full flex items-center gap-3 py-2 min-h-14 text-left border-b border-line">
        <span className={`size-10 rounded-2xl grid place-items-center text-lg shrink-0 ${l.direction === "lent" ? "bg-good-soft" : "bg-bad-soft"}`} aria-hidden="true">{l.direction === "lent" ? "↗" : "↙"}</span>
        <span className="flex-1 min-w-0">
          <span className="block font-semibold truncate">{l.person}</span>
          <span className={`block text-xs ${!l.closed && l.due_on && l.due_on < today ? "text-bad font-semibold" : "text-muted"}`}>
            {l.direction === "lent" ? t("Lent") : t("Borrowed")} {inr(l.amount)} · {short(l.given_on)}{l.due_on ? ` · ${t("due")} ${short(l.due_on)}` : ""}
          </span>
        </span>
        <span className={`font-bold tabular-nums ${l.closed ? "text-muted" : l.direction === "lent" ? "text-good-ink" : ""}`}>{l.closed ? t("Settled") : inr2(left)}</span>
      </button>
    </li>
  );
  return (
    <Card className="flex flex-col gap-2">
      <SectionTitle title={t("Lend & borrow")} action={<button onClick={() => setOpen("new")} className="text-sm font-bold underline underline-offset-4 min-h-11 px-1">＋ {t("Add")}</button>} />
      {m.loans.length === 0 ? <EmptyState icon="hands" title={t("Nothing lent or borrowed.")} text={t("Keep track of money given to or taken from friends and family.")} /> : (
        <>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-2xl bg-good-soft px-3 py-2"><p className="text-xs text-muted">{t("To receive")}</p><p className="font-extrabold tabular-nums text-good-ink">{inr2(toGet)}</p></div>
            <div className="rounded-2xl bg-field shadow-card px-3 py-2"><p className="text-xs text-muted">{t("To repay")}</p><p className="font-extrabold tabular-nums">{inr2(toPay)}</p></div>
          </div>
          <ul className="[&>li:last-child>button]:border-b-0">{openOnes.map(row)}</ul>
          {closed.length > 0 && <details><summary className="text-sm text-muted font-semibold min-h-11 flex items-center cursor-pointer">{t("Settled ({n})", { n: closed.length })}</summary><ul>{closed.map(row)}</ul></details>}
        </>
      )}
      {open && <LoanSheet loan={open === "new" ? undefined : open} onClose={() => setOpen(null)} />}
    </Card>
  );
}

/* ───────── Savings goals (moved here from the old Money screen) ───────── */
const PRESETS = ["Emergency fund", "New phone", "Vehicle", "Education", "Vacation"];
function Savings() {
  const m = useMoney();
  const confirm = useConfirm();
  const toast = useToast();
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("");
  const [addTo, setAddTo] = useState<Record<string, string>>({});
  const [edit, setEdit] = useState<Saving | null>(null);
  const db = () => createClient().from("savings_goals");

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const tg = parseAmount(target);
    if (!title.trim() || !tg) return;
    const { error } = await db().insert({ title: title.trim(), target: tg });
    if (error) return toast(error.message, "info");
    setTitle(""); setTarget(""); m.reload();
  }
  async function put(g: Saving) {
    const v = Number(addTo[g.id]);
    if (!v || !Number.isFinite(v)) return;
    await db().update({ saved: Math.max(0, Math.round((g.saved + v) * 100) / 100) }).eq("id", g.id);
    setAddTo((p) => ({ ...p, [g.id]: "" })); m.reload();
  }
  async function remove(g: Saving) {
    if (!(await confirm({ title: t("Delete this savings goal?"), text: g.title, danger: true }))) return;
    await db().delete().eq("id", g.id);
    m.reload();
    toast(t("Savings goal deleted"), "success", { label: t("Undo"), run: async () => { await db().insert(g); m.reload(); } });
  }

  return (
    <Card className="flex flex-col gap-3">
      <SectionTitle title={t("Savings goals")} />
      {m.savings.map((g) => {
        const done = g.saved >= g.target;
        return (
          <div key={g.id} className="flex flex-col gap-2 pb-3 border-b border-line last:border-b-0">
            <div className="flex justify-between gap-2 text-sm">
              <button onClick={() => setEdit(g)} className="font-semibold text-left underline decoration-dotted decoration-faint underline-offset-4 min-h-8">{g.title}</button>
              <span className="text-muted shrink-0 tabular-nums">{t("{a} of {b}", { a: inr(g.saved), b: inr(g.target) })}</span>
            </div>
            <ProgressBar value={(g.saved / g.target) * 100} label={g.title} color={done ? "bg-good" : "bg-streak"} />
            <p className="text-xs text-muted">{done ? t("Goal reached! 🎉") : t("{x} more to go · {n}%", { x: inr(g.target - g.saved), n: Math.round((g.saved / g.target) * 100) })}</p>
            <div className="flex flex-wrap gap-2">
              <input type="number" inputMode="decimal" placeholder={t("Add ₹")} value={addTo[g.id] ?? ""} aria-label={`${t("Add ₹")} · ${g.title}`}
                onChange={(e) => setAddTo((p) => ({ ...p, [g.id]: e.target.value }))} className={`${field} !w-28`} />
              <button onClick={() => put(g)} className="tap h-12 px-4 rounded-xl bg-mustard text-[#111] ring-2 ring-[color:var(--outline)] font-bold">{t("Add")}</button>
              <button onClick={() => remove(g)} className="h-12 px-3 ml-auto text-sm text-bad font-semibold">{t("Delete")}</button>
            </div>
          </div>
        );
      })}
      <form onSubmit={add} className="flex flex-col gap-2">
        <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1">
          {PRESETS.map((p) => <button key={p} type="button" onClick={() => setTitle(t(p))} className="tap shrink-0 min-h-10 px-3 rounded-full bg-field ring-2 ring-[color:var(--outline)]/50 text-sm font-semibold">{t(p)}</button>)}
        </div>
        <div className="flex gap-2 flex-wrap">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t("New goal, e.g. Emergency fund")} maxLength={120} aria-label={t("Savings goal name")} className={`${field} flex-1 !min-w-40`} />
          <input type="number" inputMode="decimal" min="1" value={target} onChange={(e) => setTarget(e.target.value)} placeholder={t("Target ₹")} aria-label={t("Target amount")} className={`${field} !w-28`} />
          <button className="h-12 px-4 rounded-xl bg-brand font-bold">{t("Add")}</button>
        </div>
      </form>
      {edit && <SavingSheet g={edit} onClose={() => setEdit(null)} onSave={async (p) => { await db().update(p).eq("id", edit.id); m.reload(); }} />}
    </Card>
  );
}

export default function PlanTab() {
  return (
    <div className="flex flex-col gap-3">
      <Budgets />
      <Recurring />
      <Loans />
      <Savings />
    </div>
  );
}
