"use client";

import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Sheet, { Pills, field, labelCls } from "@/components/Sheet";
import { Segmented } from "@/components/ui";
import { useMoney, saveTx, TX_TABLE } from "@/hooks/useMoney";
import { METHODS, defaultMethod, inr2, newId, nowTime, parseAmount, type CatKind, type Tx, type TxType } from "@/lib/money";
import { todayISO } from "@/lib/dates";
import { haptic } from "@/lib/haptic";
import { useConfirm } from "@/components/Confirm";
import { t } from "@/lib/t";

const LAST_ACC = "mlp-money-acc";
function lastAccount(): string | null { try { return localStorage.getItem(LAST_ACC); } catch { return null; } }

/** Pick one account as a row of chips. */
export function AccountPills({ value, onChange, label, exclude }: { value: string | null; onChange: (id: string) => void; label: string; exclude?: string | null }) {
  const { accounts, balances } = useMoney();
  const list = accounts.filter((a) => !a.archived && a.id !== exclude);
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1 pb-0.5">
      {list.map((a) => (
        <button key={a.id} type="button" role="radio" aria-checked={value === a.id} onClick={() => { haptic("select"); onChange(a.id); }}
          className={`tap shrink-0 min-h-12 px-3.5 rounded-2xl text-sm font-semibold flex items-center gap-2 text-left ${value === a.id ? "bg-mustard text-[#111] ring-[2.5px] ring-[color:var(--outline)] font-bold" : "bg-field text-ink ring-2 ring-[color:var(--outline)]/50"}`}>
          <span aria-hidden="true">{a.emoji}</span>
          <span className="leading-tight"><span className="block whitespace-nowrap">{a.name}</span>
            <span className={`block text-[11px] font-medium tabular-nums ${value === a.id ? "opacity-80" : "text-muted"}`}>{inr2(balances[a.id]?.balance ?? a.opening)}</span></span>
        </button>
      ))}
    </div>
  );
}

/**
 * Add or change an entry. New entries are fast: type the amount, tap a category, done
 * (account, payment method, today's date and the time are filled in). "More details" adds the rest.
 */
export default function TxSheet({ tx, startType = "expense", startCat, onClose, onSaved }: {
  tx?: Tx; startType?: TxType; /** Pre-picked category (Home chips): type the amount and save. */ startCat?: string; onClose: () => void; onSaved: (tx: Omit<Tx, "id">, isNew: boolean) => void;
}) {
  const m = useMoney();
  const confirm = useConfirm();
  const active = m.accounts.filter((a) => !a.archived);
  const firstAcc = tx?.account_id ?? (active.find((a) => a.id === lastAccount()) ?? active[0])?.id ?? null;
  const [type, setType] = useState<TxType>(tx?.type ?? startType);
  const [amount, setAmount] = useState(tx ? String(tx.amount) : "");
  const [acc, setAcc] = useState<string | null>(firstAcc);
  const [toAcc, setToAcc] = useState<string | null>(tx?.to_account ?? active.find((a) => a.id !== firstAcc)?.id ?? null);
  const [cat, setCat] = useState<string | null>(tx?.category ?? startCat ?? null);
  const [sub, setSub] = useState<string | null>(tx?.subcategory ?? null);
  const [method, setMethod] = useState<string>(tx?.method ?? defaultMethod(m.account(firstAcc)?.kind));
  const [date, setDate] = useState(tx?.date ?? todayISO());
  const [time, setTime] = useState(tx?.time ?? nowTime());
  const [note, setNote] = useState(tx?.note ?? "");
  const [receipt, setReceipt] = useState<string | null>(tx?.receipt ?? null);
  const [details, setDetails] = useState(!!tx);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const clientId = useRef(newId()); // one per sheet: a double tap can never save twice

  const kind: CatKind = type === "income" ? "income" : "expense";
  const cats = m.cats.filter((c) => c.kind === kind && !c.parent_id);
  const subs = m.cats.filter((c) => c.parent_id && c.parent_id === m.catOf(kind, cat)?.id);
  const amt = parseAmount(amount);

  function pickAccount(id: string) {
    setAcc(id);
    setMethod(defaultMethod(m.account(id)?.kind));
    if (id === toAcc) setToAcc(active.find((a) => a.id !== id)?.id ?? null);
  }

  async function save(category = cat) {
    setErr("");
    if (!amt) return setErr(t("Enter an amount above ₹0."));
    if (type === "transfer") {
      if (!acc || !toAcc) return setErr(t("Add at least two accounts to move money between them."));
      if (acc === toAcc) return setErr(t("Choose two different accounts."));
    } else if (!category) return setErr(t("Choose a category."));
    if (busy) return;
    setBusy(true);
    const row: Omit<Tx, "id"> = {
      type, date, time: time || null, amount: amt, note: note.trim() || null, account_id: acc,
      to_account: type === "transfer" ? toAcc : null, category: type === "transfer" ? null : category,
      subcategory: type === "transfer" ? null : sub, method: type === "transfer" ? null : method, receipt: type === "transfer" ? null : receipt,
      schedule_id: tx?.schedule_id ?? null,
    };
    if (tx && tx.type !== type) {
      // Type changed: move the entry to the other table.
      await createClient().from(TX_TABLE[tx.type]).delete().eq("id", tx.id);
    }
    const { error } = await saveTx({ ...row, id: tx && tx.type === type ? tx.id : undefined, client_id: clientId.current });
    setBusy(false);
    if (error) return setErr(error.message);
    try { if (acc) localStorage.setItem(LAST_ACC, acc); } catch {}
    haptic("success");
    onSaved(row, !tx);
    onClose();
  }

  async function remove() {
    if (!tx || !(await confirm({ title: t("Delete this entry?"), text: inr2(tx.amount), danger: true }))) return;
    await createClient().from(TX_TABLE[tx.type]).delete().eq("id", tx.id);
    onSaved(tx, false);
    onClose();
  }

  async function upload(file: File) {
    setErr("");
    if (file.size > 5 * 1024 * 1024) return setErr(t("Receipt must be under 5 MB."));
    const s = createClient();
    const { data } = await s.auth.getUser();
    if (!data.user) return;
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5);
    const path = `${data.user.id}/${newId()}.${ext}`;
    const { error } = await s.storage.from("receipts").upload(path, file, { contentType: file.type || undefined });
    if (error) return setErr(error.message);
    setReceipt(path);
  }
  async function openReceipt() {
    if (!receipt) return;
    const { data } = await createClient().storage.from("receipts").createSignedUrl(receipt, 120);
    if (data?.signedUrl) window.open(data.signedUrl, "_blank", "noopener");
  }

  const quick = !tx && !details && type !== "transfer";
  const title = tx ? t("Edit entry") : t("Add money entry");
  return (
    <Sheet open title={title} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <Segmented label={t("Type")} value={type} onChange={(v) => { setType(v); setCat(null); setSub(null); }}
          options={[["expense", t("Expense")], ["income", t("Income")], ["transfer", t("Transfer")]]} />

        <label className={`flex items-center gap-2 h-16 rounded-2xl border-2 bg-surface px-4 ${amount && !amt ? "border-bad" : "border-line focus-within:border-brand"}`}>
          <span className="text-2xl font-extrabold text-muted">₹</span>
          <input autoFocus={!tx} type="number" inputMode="decimal" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)}
            placeholder="0" aria-label={t("Amount (₹)")} className="flex-1 min-w-0 w-full h-full bg-transparent outline-none text-2xl font-extrabold" />
        </label>

        {active.length > 0 && (
          <div className={labelCls}>{type === "transfer" ? t("From") : type === "income" ? t("Received in") : t("Paid from")}
            <AccountPills value={acc} onChange={pickAccount} label={t("Account")} />
          </div>
        )}
        {type === "transfer" && (
          <div className={labelCls}>{t("To")}
            <AccountPills value={toAcc} onChange={setToAcc} label={t("To")} exclude={acc} />
            {active.length < 2 && <p className="text-sm text-muted font-normal">{t("Add at least two accounts to move money between them.")}</p>}
          </div>
        )}

        {type !== "transfer" && (
          <div className={labelCls}>{quick ? t("Tap a category to save") : t("Category")}
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-2" role="radiogroup" aria-label={t("Category")}>
              {cats.map((c) => {
                const hasSubs = m.cats.some((x) => x.parent_id === c.id);
                return (
                  <button key={c.id} type="button" role="radio" aria-checked={cat === c.name} disabled={quick && !amt && !hasSubs}
                    onClick={() => { setCat(c.name); setSub(null); if (quick && !hasSubs) save(c.name); }}
                    className={`tap min-h-[4.25rem] rounded-2xl flex flex-col items-center justify-center gap-0.5 px-1 text-[0.68rem] leading-tight text-center font-semibold disabled:opacity-45 ${cat === c.name ? "bg-mustard text-[#111] ring-[2.5px] ring-[color:var(--outline)] shadow-[3px_3px_0_var(--hard)]" : "bg-field ring-2 ring-[color:var(--outline)]/50"}`}>
                    <span className="text-xl" aria-hidden="true">{c.emoji}</span>
                    <span className="line-clamp-2 [overflow-wrap:anywhere] max-w-full">{m.catLabel(kind, c.name)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
        {type !== "transfer" && subs.length > 0 && (
          <div className={labelCls}>{t("Subcategory")}
            <Pills value={sub ?? ""} onChange={(v) => setSub(v || null)} label={t("Subcategory")}
              options={[["", t("None")], ...subs.map((s) => [s.name, `${s.emoji} ${s.label ?? s.name}`] as [string, string])]} />
          </div>
        )}

        {!details && !tx && (
          <button type="button" onClick={() => setDetails(true)} className="tap self-start min-h-12 -my-1 px-1 text-[15px] font-bold underline underline-offset-4">
            {t("More details (date, payment method, note, receipt)")} ▾
          </button>
        )}
        {details && (
          <>
            {type !== "transfer" && (
              <div className={labelCls}>{t("Payment method")}
                <Pills value={method} onChange={setMethod} label={t("Payment method")} options={METHODS.map(([k, l, e]) => [k, `${e} ${t(l)}`])} />
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <label className={labelCls}>{t("Date")}<input type="date" value={date} onChange={(e) => setDate(e.target.value || todayISO())} className={field} /></label>
              <label className={labelCls}>{t("Time")}<input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={field} /></label>
            </div>
            <label className={labelCls}>{t("Note")}
              <input value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder={t("Optional")} className={field} />
            </label>
            {type !== "transfer" && (
              <div className={labelCls}>{t("Receipt")}
                {receipt ? (
                  <div className="flex gap-2">
                    <button type="button" onClick={openReceipt} className="tap h-12 flex-1 rounded-full bg-field ring-2 ring-[color:var(--outline)] font-semibold">📎 {t("View receipt")}</button>
                    <button type="button" onClick={() => setReceipt(null)} className="tap h-12 px-4 rounded-xl text-bad font-semibold hover:bg-bad-soft">{t("Remove")}</button>
                  </div>
                ) : (
                  <label className="tap h-12 rounded-xl border-2 border-dashed border-line grid place-items-center font-bold underline underline-offset-4 cursor-pointer">
                    📎 {t("Add photo or PDF")}
                    <input type="file" accept="image/*,application/pdf" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); }} />
                  </label>
                )}
              </div>
            )}
          </>
        )}

        {err && <p role="alert" className="text-sm text-bad font-semibold">{err}</p>}
        {(!quick || (cat && (subs.length > 0 || cat === startCat))) && (
          <div className={`grid gap-2 ${tx ? "grid-cols-[auto_1fr]" : ""}`}>
            {tx && <button type="button" onClick={remove} className="tap h-12 px-4 rounded-2xl bg-bad-soft text-bad font-bold">{t("Delete")}</button>}
            <button type="button" onClick={() => save()} disabled={busy} className="tap h-12 rounded-2xl bg-brand font-bold disabled:opacity-60">
              {amt ? t("Save {x}", { x: inr2(amt) }) : t("Save")}
            </button>
          </div>
        )}
      </div>
    </Sheet>
  );
}
