"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Sheet, { field, labelCls } from "@/components/Sheet";
import { Segmented } from "@/components/ui";
import { useMoney } from "@/hooks/useMoney";
import { CAT_COLORS, CAT_EMOJIS, type Cat, type CatKind } from "@/lib/money";
import { useToast } from "@/components/Toast";
import { t } from "@/lib/t";

function EmojiGrid({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="grid grid-cols-9 gap-1" role="radiogroup" aria-label={t("Icon")}>
      {CAT_EMOJIS.map((x) => (
        <button key={x} type="button" role="radio" aria-checked={value === x} onClick={() => onChange(x)}
          className={`tap h-10 rounded-lg text-lg ${value === x ? "bg-brand-soft ring-2 ring-brand" : "bg-segment"}`}>{x}</button>
      ))}
    </div>
  );
}
function ColorRow({ value, onChange }: { value: string | null; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t("Colour")}>
      {CAT_COLORS.map((c) => (
        <button key={c} type="button" role="radio" aria-checked={value === c} aria-label={c} onClick={() => onChange(c)}
          className={`tap size-10 rounded-full ${value === c ? "ring-2 ring-offset-2 ring-ink ring-offset-surface" : ""}`} style={{ background: c }} />
      ))}
    </div>
  );
}

/** Edit one category: name, icon, colour, subcategories; delete it (its entries move to another category first). */
function CategoryEdit({ cat, onBack }: { cat: Cat; onBack: () => void }) {
  const m = useMoney();
  const toast = useToast();
  const [label, setLabel] = useState(m.catLabel(cat.kind, cat.name));
  const [emoji, setEmoji] = useState(cat.emoji);
  const [color, setColor] = useState<string | null>(cat.color);
  const [subName, setSubName] = useState("");
  const [moveTo, setMoveTo] = useState("");
  const [uses, setUses] = useState<number | null>(null);
  const [err, setErr] = useState("");
  const subs = m.cats.filter((c) => c.parent_id === cat.id);
  const others = m.cats.filter((c) => c.kind === cat.kind && !c.parent_id && c.id !== cat.id);
  const s = createClient();

  async function save() {
    const l = label.trim();
    if (!l) return;
    const { error } = await s.from("money_categories").update({ label: l === m.catLabel(cat.kind, cat.name) && !cat.label ? null : l, emoji, color }).eq("id", cat.id);
    if (error) return setErr(error.message);
    await m.reload(); onBack();
  }
  async function addSub() {
    const n = subName.trim();
    if (!n) return;
    const { error } = await s.from("money_categories").insert({ kind: cat.kind, name: n, emoji: cat.emoji, parent_id: cat.id });
    if (error) return setErr(error.code === "23505" ? t("That category already exists.") : error.message);
    setSubName(""); m.reload();
  }
  async function removeSub(sc: Cat) {
    const col = cat.kind === "expense" ? "category" : "source";
    await s.from(cat.kind === "expense" ? "expenses" : "incomes").update({ subcategory: null }).eq(col, cat.name).eq("subcategory", sc.name);
    await s.from("money_categories").delete().eq("id", sc.id);
    m.reload();
  }
  async function countUses() {
    const col = cat.kind === "expense" ? "category" : "source";
    const [a, b] = await Promise.all([
      s.from(cat.kind === "expense" ? "expenses" : "incomes").select("id", { count: "exact", head: true }).eq(col, cat.name),
      s.from("money_schedules").select("id", { count: "exact", head: true }).eq("kind", cat.kind).eq("category", cat.name),
    ]);
    return (a.count ?? 0) + (b.count ?? 0);
  }
  async function remove() {
    setErr("");
    const n = await countUses();
    if (n > 0 && !moveTo) { setUses(n); return; }
    if (n > 0) {
      const col = cat.kind === "expense" ? "category" : "source";
      const r1 = await s.from(cat.kind === "expense" ? "expenses" : "incomes").update({ [col]: moveTo, subcategory: null }).eq(col, cat.name);
      const r2 = await s.from("money_schedules").update({ category: moveTo, subcategory: null }).eq("kind", cat.kind).eq("category", cat.name);
      if (r1.error || r2.error) return setErr((r1.error ?? r2.error)!.message);
      // Never delete while entries still point at it.
      if ((await countUses()) > 0) return setErr(t("Some entries could not be moved. Nothing was deleted."));
    }
    if (cat.kind === "expense") await s.from("money_category_budgets").delete().eq("category", cat.name);
    const { error } = await s.from("money_categories").delete().eq("id", cat.id);
    if (error) return setErr(error.message);
    toast(n > 0 ? t("Deleted. {n} entries moved to {c}.", { n, c: m.catLabel(cat.kind, moveTo) }) : t("Category deleted"));
    await m.reload(); onBack();
  }

  return (
    <div className="flex flex-col gap-4">
      <button type="button" onClick={onBack} className="tap self-start min-h-11 px-1 font-bold underline underline-offset-4">‹ {t("All categories")}</button>
      <label className={labelCls}>{t("Name")}<input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={40} className={field} /></label>
      <div className={labelCls}>{t("Icon")}<EmojiGrid value={emoji} onChange={setEmoji} /></div>
      <div className={labelCls}>{t("Colour")}<ColorRow value={color} onChange={setColor} /></div>
      <button type="button" onClick={save} className="tap h-12 rounded-2xl bg-brand font-bold">{t("Save")}</button>

      <div className={labelCls}>{t("Subcategories")}
        {subs.length > 0 && (
          <ul className="flex flex-col rounded-xl border border-line px-3">
            {subs.map((sc) => (
              <li key={sc.id} className="flex items-center gap-2 min-h-12 border-b border-line last:border-b-0 font-normal">
                <span className="flex-1">{sc.label ?? sc.name}</span>
                <button type="button" onClick={() => removeSub(sc)} className="tap min-h-11 px-2 text-sm text-bad font-semibold">{t("Remove")}</button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex gap-2">
          <input value={subName} onChange={(e) => setSubName(e.target.value)} maxLength={40} placeholder={t("e.g. Petrol, Bus, Auto")}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSub(); } }} className={`${field} flex-1 min-w-0`} />
          <button type="button" onClick={addSub} disabled={!subName.trim()} className="tap h-12 px-4 rounded-xl bg-mustard text-[#111] ring-2 ring-[color:var(--outline)] font-bold disabled:opacity-50">{t("Add")}</button>
        </div>
      </div>

      <div className="rounded-2xl bg-bad-soft p-3 flex flex-col gap-2">
        {uses ? (
          <>
            <p className="text-sm font-semibold">{t("{n} entries use this category. Move them to:", { n: uses })}</p>
            <select value={moveTo} onChange={(e) => setMoveTo(e.target.value)} aria-label={t("Move entries to")} className={field}>
              <option value="">{t("Choose a category")}</option>
              {others.map((o) => <option key={o.id} value={o.name}>{o.emoji} {m.catLabel(o.kind, o.name)}</option>)}
            </select>
            <button type="button" onClick={remove} disabled={!moveTo} className="tap h-12 rounded-xl bg-bad text-white font-bold disabled:opacity-50">{t("Move and delete")}</button>
          </>
        ) : (
          <button type="button" onClick={remove} className="tap h-12 rounded-xl text-bad font-bold">{t("Delete this category")}</button>
        )}
      </div>
      {err && <p role="alert" className="text-sm text-bad font-semibold">{err}</p>}
    </div>
  );
}

/** Income and expense categories: add your own, change name / icon / colour, subcategories, safe delete. */
export default function Categories({ onClose }: { onClose: () => void }) {
  const m = useMoney();
  const [kind, setKind] = useState<CatKind>("expense");
  const [editing, setEditing] = useState<Cat | null>(null);
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("📦");
  const [color, setColor] = useState<string | null>(CAT_COLORS[0]);
  const [adding, setAdding] = useState(false);
  const [err, setErr] = useState("");
  const list = m.cats.filter((c) => c.kind === kind && !c.parent_id);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const n = name.trim();
    if (!n) return;
    if (list.some((c) => c.name.toLowerCase() === n.toLowerCase() || m.catLabel(kind, c.name).toLowerCase() === n.toLowerCase())) return setErr(t("That category already exists."));
    const { error } = await createClient().from("money_categories").insert({ kind, name: n, emoji, color, sort: 90 });
    if (error) return setErr(error.message);
    setName(""); setErr(""); setAdding(false);
    m.reload();
  }

  const live = editing ? m.cats.find((c) => c.id === editing.id) : null;
  return (
    <Sheet open title={t("Categories")} onClose={onClose}>
      {live ? <CategoryEdit key={live.id} cat={live} onBack={() => setEditing(null)} /> : (
        <div className="flex flex-col gap-4">
          <Segmented label={t("Type")} value={kind} onChange={setKind} options={[["expense", t("Expense")], ["income", t("Income")]]} />
          <ul className="flex flex-col">
            {list.map((c) => {
              const n = m.cats.filter((x) => x.parent_id === c.id).length;
              return (
                <li key={c.id}>
                  <button onClick={() => setEditing(c)} className="tap w-full flex items-center gap-3 min-h-14 border-b border-line text-left">
                    <span className="size-10 rounded-xl grid place-items-center text-lg" style={{ background: `color-mix(in srgb, ${c.color ?? "#868e96"} 16%, transparent)` }} aria-hidden="true">{c.emoji}</span>
                    <span className="flex-1 min-w-0"><span className="block font-semibold truncate">{m.catLabel(kind, c.name)}</span>
                      {n > 0 && <span className="block text-xs text-muted">{t("{n} subcategories", { n })}</span>}</span>
                    <span className="text-faint" aria-hidden="true">›</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {adding ? (
            <form onSubmit={add} className="flex flex-col gap-3 rounded-2xl bg-field shadow-card p-3">
              <label className={labelCls}>{t("New category name")}
                <input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder={kind === "expense" ? t("e.g. Petrol, School fees") : t("e.g. Tuition fees, Pension")} className={field} />
              </label>
              <EmojiGrid value={emoji} onChange={setEmoji} />
              <ColorRow value={color} onChange={setColor} />
              {err && <p role="alert" className="text-sm text-bad">{err}</p>}
              <button disabled={!name.trim()} className="tap h-12 rounded-2xl bg-brand font-bold disabled:opacity-50">{t("Add category")}</button>
            </form>
          ) : (
            <button onClick={() => setAdding(true)} className="tap h-12 rounded-2xl border-2 border-dashed border-line font-bold underline underline-offset-4">＋ {t("New category")}</button>
          )}
        </div>
      )}
    </Sheet>
  );
}
