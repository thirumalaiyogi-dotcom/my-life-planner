"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Sheet, { Pills, field, labelCls } from "@/components/Sheet";
import { Card } from "@/components/ui";
import { loadTx, useMoney } from "@/hooks/useMoney";
import { ACCOUNT_KINDS, ACCOUNT_PRESETS, inr2, type Account, type AccountKind, type Tx } from "@/lib/money";
import { addDays, todayISO } from "@/lib/dates";
import TxRow from "./TxRow";
import { useToast } from "@/components/Toast";
import { t } from "@/lib/t";

/** Add or change an account: name, type, opening balance, icon; archive keeps its history. */
function AccountSheet({ acc, onClose }: { acc?: Account; onClose: () => void }) {
  const m = useMoney();
  const [name, setName] = useState(acc?.name ?? "");
  const [kind, setKind] = useState<AccountKind>(acc?.kind ?? "bank");
  const [opening, setOpening] = useState(acc ? String(acc.opening) : "");
  const [emoji, setEmoji] = useState(acc?.emoji ?? "🏦");
  const [err, setErr] = useState("");
  const s = createClient();

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const n = name.trim();
    const o = opening.trim() === "" ? 0 : Number(opening);
    if (!n) return setErr(t("Give the account a name."));
    if (!Number.isFinite(o) || Math.abs(o) >= 1e11) return setErr(t("Enter a valid opening balance."));
    const row = { name: n, kind, opening: Math.round(o * 100) / 100, emoji };
    const { error } = acc ? await s.from("money_accounts").update(row).eq("id", acc.id) : await s.from("money_accounts").insert({ ...row, sort: m.accounts.length + 1 });
    if (error) return setErr(error.message);
    await m.reload(); onClose();
  }
  async function archive(v: boolean) {
    if (!acc) return;
    await s.from("money_accounts").update({ archived: v }).eq("id", acc.id);
    await m.reload(); onClose();
  }

  return (
    <Sheet open title={acc ? t("Edit account") : t("New account")} onClose={onClose}>
      <form onSubmit={save} className="flex flex-col gap-4">
        {!acc && (
          <div className="flex flex-wrap gap-2">
            {ACCOUNT_PRESETS.map((p) => (
              <button key={p.name} type="button" onClick={() => { setName(p.name); setKind(p.kind); setEmoji(p.emoji); }}
                className="tap min-h-11 px-3 rounded-full bg-field ring-2 ring-[color:var(--outline)]/50 text-sm font-semibold">{p.emoji} {t(p.name)}</button>
            ))}
          </div>
        )}
        <label className={labelCls}>{t("Account name")}<input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder={t("e.g. SBI savings")} className={field} /></label>
        <div className={labelCls}>{t("Type")}
          <Pills value={kind} onChange={(k) => { setKind(k); setEmoji(ACCOUNT_KINDS.find(([x]) => x === k)?.[2] ?? emoji); }} label={t("Type")}
            options={ACCOUNT_KINDS.map(([k, l, e]) => [k, `${e} ${t(l)}`])} />
        </div>
        <label className={labelCls}>{kind === "card" ? t("Amount you owe now (enter as minus, e.g. -2500)") : t("Opening balance (₹)")}
          <input type="number" inputMode="decimal" step="0.01" value={opening} onChange={(e) => setOpening(e.target.value)} placeholder="0" className={field} />
        </label>
        <p className="text-xs text-muted">{t("Google Pay, PhonePe and Paytm UPI are ways to pay, not accounts: pick them as the payment method and the money comes from your bank. Add a wallet only if money is stored in it.")}</p>
        {err && <p role="alert" className="text-sm text-bad">{err}</p>}
        <button className="tap h-12 rounded-2xl bg-brand font-bold">{t("Save")}</button>
        {acc && (
          <button type="button" onClick={() => archive(!acc.archived)} className="tap h-12 rounded-full bg-field ring-2 ring-[color:var(--outline)] font-bold">
            {acc.archived ? t("Bring back this account") : t("Archive (hide, keep history)")}
          </button>
        )}
      </form>
    </Sheet>
  );
}

/** One account: balance, money in / out, and its recent history. */
function AccountDetail({ acc, onClose, onEdit, onOpenTx }: { acc: Account; onClose: () => void; onEdit: () => void; onOpenTx: (tx: Tx) => void }) {
  const m = useMoney();
  const [list, setList] = useState<Tx[] | null>(null);
  useEffect(() => {
    let alive = true;
    loadTx(addDays(todayISO(), -365), addDays(todayISO(), 400)).then((x) => {
      if (alive) setList(x.filter((r) => r.account_id === acc.id || r.to_account === acc.id).slice(0, 100));
    });
    return () => { alive = false; };
  }, [acc.id, m.ver]);
  const b = m.balances[acc.id];
  return (
    <Sheet open title={`${acc.emoji} ${acc.name}`} onClose={onClose}>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-2xl bg-field shadow-card p-2.5"><p className="text-xs text-muted">{acc.kind === "card" && (b?.balance ?? 0) < 0 ? t("You owe") : t("Balance")}</p><p className="font-extrabold tabular-nums">{inr2(Math.abs(b?.balance ?? acc.opening))}</p></div>
        <div className="rounded-2xl bg-field shadow-card p-2.5"><p className="text-xs text-muted">{t("Money in")}</p><p className="font-bold tabular-nums text-good">{inr2(b?.money_in ?? 0)}</p></div>
        <div className="rounded-2xl bg-field shadow-card p-2.5"><p className="text-xs text-muted">{t("Money out")}</p><p className="font-bold tabular-nums">{inr2(b?.money_out ?? 0)}</p></div>
      </div>
      <p className="text-xs text-muted">{t("Opening balance")}: {inr2(acc.opening)}</p>
      <button onClick={onEdit} className="tap h-12 rounded-full bg-field ring-2 ring-[color:var(--outline)] font-bold">{t("Edit account")}</button>
      <h3 className="font-bold">{t("History (last 12 months)")}</h3>
      {!list ? <p className="text-sm text-muted">…</p> : list.length === 0 ? <p className="text-sm text-muted">{t("No entries in this account yet.")}</p> : (
        <ul>{list.map((x) => <TxRow key={x.type + x.id} tx={x} onOpen={() => onOpenTx(x)} />)}</ul>
      )}
    </Sheet>
  );
}

export default function AccountsTab({ onTransfer, onOpenTx }: { onTransfer: () => void; onOpenTx: (tx: Tx) => void }) {
  const m = useMoney();
  const toast = useToast();
  const [sheet, setSheet] = useState<null | "new" | { edit: Account } | { view: Account }>(null);
  const [linkTo, setLinkTo] = useState("");
  const active = m.accounts.filter((a) => !a.archived);
  const archived = m.accounts.filter((a) => a.archived);
  const total = active.reduce((s, a) => s + (m.balances[a.id]?.balance ?? a.opening), 0);

  async function linkOld() {
    const to = linkTo || active.find((a) => a.kind === "cash")?.id || active[0]?.id;
    if (!to) return;
    const s = createClient();
    await Promise.all([s.from("expenses").update({ account_id: to }).is("account_id", null), s.from("incomes").update({ account_id: to }).is("account_id", null)]);
    toast(t("Older entries linked to {x}", { x: m.account(to)?.name ?? "" }));
    m.reload();
  }

  return (
    <div className="flex flex-col gap-3">
      <section className="rounded-[28px] p-5 text-[#111] bg-[#ffe7a0] shadow-card">
        <p className="text-sm text-[#111]/75 font-medium">{t("Total balance")}</p>
        <p className="font-number text-4xl tracking-tight tabular-nums">{total < 0 ? "−" : ""}{inr2(Math.abs(total))}</p>
        <p className="text-xs text-[#111]/70 mt-1">{t("All your accounts together. Transfers between them do not change this.")}</p>
      </section>
      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => setSheet("new")} className="tap h-12 rounded-full bg-brand font-bold text-sm">＋ {t("Account")}</button>
        <button onClick={onTransfer} className="tap h-12 rounded-full bg-surface shadow-card font-bold text-sm">⇄ {t("Transfer")}</button>
      </div>

      <ul className="flex flex-col gap-3">
          {active.map((a) => {
            const bal = m.balances[a.id]?.balance ?? a.opening;
            return (
              <li key={a.id}>
                <button onClick={() => setSheet({ view: a })} className="tap w-full flex items-center gap-3 min-h-16 bg-surface shadow-card rounded-3xl p-3 text-left">
                  <span className="size-12 rounded-2xl bg-mustard/60 ring-2 ring-[color:var(--outline)] grid place-items-center text-xl shrink-0" aria-hidden="true">{a.emoji}</span>
                  <span className="flex-1 min-w-0"><span className="block font-semibold truncate">{a.name}</span>
                    <span className="block text-xs text-muted">{t(ACCOUNT_KINDS.find(([k]) => k === a.kind)?.[1] ?? "")}</span></span>
                  <span className={`text-right font-number text-lg tabular-nums ${bal < 0 ? "text-bad" : ""}`}>
                    {a.kind === "card" && bal < 0 ? <><span className="block text-[11px] font-semibold text-muted">{t("You owe")}</span>{inr2(-bal)}</> : `${bal < 0 ? "−" : ""}${inr2(Math.abs(bal))}`}
                  </span>
                </button>
              </li>
            );
          })}
      </ul>

      {m.unlinked > 0 && active.length > 0 && (
        <Card className="flex flex-col gap-2">
          <p className="text-sm font-semibold">{t("{n} older entries are not linked to any account, so they are not in these balances.", { n: m.unlinked })}</p>
          <div className="flex gap-2">
            <select value={linkTo} onChange={(e) => setLinkTo(e.target.value)} aria-label={t("Account")} className="h-12 flex-1 min-w-0 rounded-xl border border-line bg-surface px-2">
              {active.map((a) => <option key={a.id} value={a.id}>{a.emoji} {a.name}</option>)}
            </select>
            <button onClick={linkOld} className="tap h-12 px-4 rounded-xl bg-mustard text-[#111] ring-2 ring-[color:var(--outline)] font-bold">{t("Link them")}</button>
          </div>
        </Card>
      )}

      {archived.length > 0 && (
        <details className="rounded-2xl bg-surface shadow-card px-4 py-2">
          <summary className="min-h-11 flex items-center font-semibold text-muted cursor-pointer">{t("Archived accounts")} ({archived.length})</summary>
          <ul>{archived.map((a) => (
            <li key={a.id}><button onClick={() => setSheet({ edit: a })} className="tap w-full min-h-12 text-left flex justify-between"><span>{a.emoji} {a.name}</span><span className="text-sm font-bold underline underline-offset-4">{t("Edit")}</span></button></li>
          ))}</ul>
        </details>
      )}

      {sheet === "new" && <AccountSheet onClose={() => setSheet(null)} />}
      {sheet && typeof sheet === "object" && "edit" in sheet && <AccountSheet acc={sheet.edit} onClose={() => setSheet(null)} />}
      {sheet && typeof sheet === "object" && "view" in sheet && (
        <AccountDetail acc={sheet.view} onClose={() => setSheet(null)} onEdit={() => setSheet({ edit: sheet.view })} onOpenTx={(x) => { setSheet(null); onOpenTx(x); }} />
      )}
    </div>
  );
}
