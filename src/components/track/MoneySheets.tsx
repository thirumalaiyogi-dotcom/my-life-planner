"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Sheet, { Pills, field, labelCls } from "@/components/Sheet";
import { CATEGORIES, CATEGORY_EMOJI, inr } from "@/lib/money";
import { addDays, todayISO } from "@/lib/dates";
import { t } from "@/lib/t";

export type Expense = { id: string; spent_on: string; amount: number; category: string; note: string | null };
export type Income = { id: string; received_on: string; amount: number; source: string; note: string | null };
export type Saving = { id: string; title: string; target: number; saved: number };
export type MyCategory = { id: string; name: string; emoji: string };

export const INCOME_SOURCES = ["Salary", "Business", "Rent", "Gift", "Other"];
const EMOJIS = ["⛽", "🏠", "📱", "💡", "🎓", "🐄", "🚗", "🏍️", "✈️", "🎁", "💇", "🧒", "👴", "🙏", "🏋️", "🐶", "☕", "🍺", "💳", "🏦", "🌾", "🛠️", "🧴", "📦"];

export function emojiFor(cat: string, mine: MyCategory[]) {
  return CATEGORY_EMOJI[cat] ?? mine.find((c) => c.name === cat)?.emoji ?? "📦";
}
export function allCategories(mine: MyCategory[]) {
  return [...CATEGORIES.filter((c) => c !== "Other"), ...mine.map((c) => c.name), "Other"];
}

/** Add your own expense categories (name + emoji) and remove them. */
export function CategorySheet({ mine, onClose, onChange }: { mine: MyCategory[]; onClose: () => void; onChange: () => void }) {
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("⛽");
  const [err, setErr] = useState("");

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const n = name.trim();
    if (!n) return;
    if (allCategories(mine).some((c) => c.toLowerCase() === n.toLowerCase())) return setErr(t("That category already exists."));
    const { error } = await createClient().from("expense_categories").insert({ name: n, emoji });
    if (error) return setErr(error.message);
    setName(""); setErr("");
    onChange();
  }
  async function remove(id: string) {
    await createClient().from("expense_categories").delete().eq("id", id);
    onChange();
  }

  return (
    <Sheet open title={t("My categories")} onClose={onClose}>
      <form onSubmit={add} className="flex flex-col gap-3">
        <label className={labelCls}>{t("Category name")}
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder={t("e.g. Petrol, School fees")} className={field} />
        </label>
        <div className="grid grid-cols-8 gap-1.5" role="radiogroup" aria-label={t("Icon")}>
          {EMOJIS.map((x) => (
            <button key={x} type="button" role="radio" aria-checked={emoji === x} onClick={() => setEmoji(x)}
              className={`tap h-10 rounded-xl text-xl ${emoji === x ? "bg-brand-soft ring-2 ring-brand" : "bg-segment"}`}>{x}</button>
          ))}
        </div>
        {err && <p role="alert" className="text-sm text-bad">{err}</p>}
        <button disabled={!name.trim()} className="tap h-12 rounded-2xl bg-brand text-white font-bold disabled:opacity-50">{t("Add category")}</button>
      </form>
      {mine.length > 0 && (
        <ul className="flex flex-col">
          {mine.map((c) => (
            <li key={c.id} className="flex items-center gap-3 py-2 border-b border-line last:border-b-0">
              <span className="text-xl" aria-hidden="true">{c.emoji}</span>
              <span className="flex-1 font-semibold">{c.name}</span>
              <button onClick={() => remove(c.id)} className="tap min-h-10 px-3 rounded-xl text-sm text-bad font-semibold hover:bg-bad-soft">{t("Remove")}</button>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted">{t("Removing a category keeps your old expenses.")}</p>
    </Sheet>
  );
}

/** Fix an expense: amount, category, note or date. */
export function ExpenseSheet({ exp, mine, onClose, onSave, onDelete }: {
  exp: Expense; mine: MyCategory[]; onClose: () => void; onSave: (p: Partial<Expense>) => void; onDelete: () => void;
}) {
  const [amount, setAmount] = useState(String(exp.amount));
  const [category, setCategory] = useState(exp.category);
  const [note, setNote] = useState(exp.note ?? "");
  const [date, setDate] = useState(exp.spent_on);
  const cats = allCategories(mine);
  if (!cats.includes(exp.category)) cats.push(exp.category);
  return (
    <Sheet open title={t("Edit expense")} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); const a = Number(amount); if (!(a > 0)) return; onSave({ amount: a, category, note: note.trim() || null, spent_on: date }); onClose(); }} className="flex flex-col gap-4">
        <label className={labelCls}>{t("Amount (₹)")}
          <input type="number" inputMode="decimal" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className={`${field} text-xl font-extrabold`} />
        </label>
        <label className={labelCls}>{t("Category")}
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={field}>
            {cats.map((c) => <option key={c} value={c}>{emojiFor(c, mine)} {t(c)}</option>)}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className={labelCls}>{t("Date")}
            <input type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value || exp.spent_on)} className={field} />
          </label>
          <label className={labelCls}>{t("Note")}
            <input value={note} maxLength={120} onChange={(e) => setNote(e.target.value)} placeholder={t("Optional")} className={field} />
          </label>
        </div>
        <div className="grid grid-cols-[auto_1fr] gap-2 pt-1">
          <button type="button" onClick={() => { onDelete(); onClose(); }} className="tap h-12 px-4 rounded-2xl bg-bad-soft text-bad font-bold">{t("Delete")}</button>
          <button className="tap h-12 rounded-2xl bg-brand text-white font-bold">{t("Save")}</button>
        </div>
      </form>
    </Sheet>
  );
}

/** Add or edit an income entry. */
export function IncomeSheet({ inc, onClose, onSave, onDelete }: {
  inc?: Income; onClose: () => void; onSave: (p: Omit<Income, "id">) => void; onDelete?: () => void;
}) {
  const [amount, setAmount] = useState(inc ? String(inc.amount) : "");
  const [source, setSource] = useState(inc?.source ?? "Salary");
  const [custom, setCustom] = useState(inc && !INCOME_SOURCES.includes(inc.source) ? inc.source : "");
  const [date, setDate] = useState(inc?.received_on ?? todayISO());
  const [note, setNote] = useState(inc?.note ?? "");
  const isCustom = !INCOME_SOURCES.includes(source) || source === "Other";
  return (
    <Sheet open title={inc ? t("Edit income") : t("Add income")} onClose={onClose}>
      <form onSubmit={(e) => {
        e.preventDefault();
        const a = Number(amount);
        if (!(a > 0)) return;
        const src = source === "Other" && custom.trim() ? custom.trim() : source;
        onSave({ amount: a, source: src, received_on: date, note: note.trim() || null });
        onClose();
      }} className="flex flex-col gap-4">
        <label className={labelCls}>{t("Amount (₹)")}
          <input type="number" inputMode="decimal" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" className={`${field} text-xl font-extrabold`} />
        </label>
        <div className={labelCls}>{t("From")}
          <Pills value={INCOME_SOURCES.includes(source) ? source : "Other"} onChange={setSource} label={t("From")} options={INCOME_SOURCES.map((s) => [s, t(s)])} />
          {isCustom && <input value={custom} onChange={(e) => setCustom(e.target.value)} maxLength={60} placeholder={t("e.g. Freelance work")} className={field} />}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className={labelCls}>{t("Date")}
            <input type="date" value={date} onChange={(e) => setDate(e.target.value || todayISO())} className={field} />
          </label>
          <label className={labelCls}>{t("Note")}
            <input value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder={t("Optional")} className={field} />
          </label>
        </div>
        <div className={`grid ${onDelete ? "grid-cols-[auto_1fr]" : ""} gap-2 pt-1`}>
          {onDelete && <button type="button" onClick={() => { onDelete(); onClose(); }} className="tap h-12 px-4 rounded-2xl bg-bad-soft text-bad font-bold">{t("Delete")}</button>}
          <button disabled={!(Number(amount) > 0)} className="tap h-12 rounded-2xl bg-brand text-white font-bold disabled:opacity-50">{t("Save")}</button>
        </div>
      </form>
    </Sheet>
  );
}

/** Rename a savings goal, change its target, or fix the saved amount. */
export function SavingSheet({ g, onClose, onSave }: { g: Saving; onClose: () => void; onSave: (p: Partial<Saving>) => void }) {
  const [title, setTitle] = useState(g.title);
  const [target, setTarget] = useState(String(g.target));
  const [saved, setSaved] = useState(String(g.saved));
  return (
    <Sheet open title={t("Edit savings goal")} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); const tg = Number(target); if (!title.trim() || !(tg > 0)) return; onSave({ title: title.trim(), target: tg, saved: Math.max(0, Number(saved) || 0) }); onClose(); }} className="flex flex-col gap-4">
        <label className={labelCls}>{t("Savings goal name")}
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} className={field} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className={labelCls}>{t("Target ₹")}
            <input type="number" inputMode="decimal" min="1" value={target} onChange={(e) => setTarget(e.target.value)} className={field} />
          </label>
          <label className={labelCls}>{t("Saved so far ₹")}
            <input type="number" inputMode="decimal" min="0" value={saved} onChange={(e) => setSaved(e.target.value)} className={field} />
          </label>
        </div>
        <button className="tap h-12 rounded-2xl bg-brand text-white font-bold">{t("Save")}</button>
      </form>
    </Sheet>
  );
}

/** Find expenses by word, category and dates, with the total. */
export function ExpenseSearch({ mine, onClose }: { mine: MyCategory[]; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [from, setFrom] = useState(() => addDays(todayISO(), -90));
  const [to, setTo] = useState(todayISO);
  const [rows, setRows] = useState<Expense[] | null>(null);

  useEffect(() => {
    let alive = true;
    const id = setTimeout(async () => {
      let qb = createClient().from("expenses").select("id,spent_on,amount,category,note").gte("spent_on", from).lte("spent_on", to);
      if (cat) qb = qb.eq("category", cat);
      const term = q.trim().replace(/[%_\\,()]/g, " ").trim();
      if (term) qb = qb.or(`note.ilike.%${term}%,category.ilike.%${term}%`);
      const { data } = await qb.order("spent_on", { ascending: false }).limit(300);
      if (alive) setRows((data ?? []).map((x) => ({ ...x, amount: Number(x.amount) })));
    }, 250);
    return () => { alive = false; clearTimeout(id); };
  }, [q, cat, from, to]);

  const total = (rows ?? []).reduce((s, r) => s + r.amount, 0);
  return (
    <Sheet open title={t("Search expenses")} onClose={onClose}>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Type a word, e.g. petrol")} className={field} />
      <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label={t("Category")} className={field}>
        <option value="">{t("All categories")}</option>
        {allCategories(mine).map((c) => <option key={c} value={c}>{emojiFor(c, mine)} {t(c)}</option>)}
      </select>
      <div className="grid grid-cols-2 gap-3">
        <label className={labelCls}>{t("From")}<input type="date" value={from} onChange={(e) => setFrom(e.target.value || from)} className={field} /></label>
        <label className={labelCls}>{t("To")}<input type="date" value={to} onChange={(e) => setTo(e.target.value || to)} className={field} /></label>
      </div>
      {rows && (
        <div className="rounded-2xl bg-brand-soft text-brand px-4 py-3 flex justify-between font-bold">
          <span>{t("{n} expenses", { n: rows.length })}</span><span>{inr(total)}</span>
        </div>
      )}
      {rows && rows.length > 0 && (
        <ul className="flex flex-col">
          {rows.map((e) => (
            <li key={e.id} className="flex items-center gap-3 py-2 border-b border-line last:border-b-0">
              <span className="text-xl" aria-hidden="true">{emojiFor(e.category, mine)}</span>
              <span className="flex-1 min-w-0"><span className="block font-semibold truncate">{e.note || t(e.category)}</span>
                <span className="block text-xs text-muted">{t(e.category)} · {e.spent_on.slice(8)}/{e.spent_on.slice(5, 7)}/{e.spent_on.slice(2, 4)}</span></span>
              <span className="font-bold">{inr(e.amount)}</span>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}
