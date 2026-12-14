"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { loadTx, useMoney } from "@/hooks/useMoney";
import { inr, methodLabel, type Tx } from "@/lib/money";
import { canvasToPdf, renderReport, saveBlob, type ReportDoc } from "@/lib/reportExport";
import { todayISO, toISODate } from "@/lib/dates";
import Sheet, { field, labelCls } from "@/components/Sheet";
import { useConfirm } from "@/components/Confirm";
import { periodLabel, type Period } from "./Period";
import { locale, t } from "@/lib/t";

/** Tables in the order they must be put back (a row only points at rows above it). */
const BACKUP: { table: string; key: string }[] = [
  { table: "money_accounts", key: "id" }, { table: "money_categories", key: "id" }, { table: "money_schedules", key: "id" },
  { table: "expenses", key: "id" }, { table: "incomes", key: "id" }, { table: "money_transfers", key: "id" },
  { table: "money_loans", key: "id" }, { table: "money_loan_payments", key: "id" }, { table: "money_category_budgets", key: "user_id,category" },
  { table: "money_settings", key: "user_id" }, { table: "budgets", key: "user_id,month" }, { table: "savings_goals", key: "id" },
];
const BACKUP_KIND = "my-life-planner-money";

function csvCell(v: unknown) {
  const s = v == null ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export default function ExportSheet({ period, onClose }: { period: Period; onClose: () => void }) {
  const m = useMoney();
  const confirm = useConfirm();
  const [from, setFrom] = useState(period.from);
  const [to, setTo] = useState(period.to);
  const [month, setMonth] = useState(todayISO().slice(0, 7));
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const kindOf = (x: Tx) => (x.type === "income" ? "income" : "expense");
  const catName = (x: Tx) => (x.type === "transfer" ? "" : m.catLabel(kindOf(x), x.category));
  const subName = (x: Tx) => (x.subcategory ? m.cats.find((c) => c.parent_id === m.catOf(kindOf(x), x.category)?.id && c.name === x.subcategory)?.label ?? x.subcategory : "");

  async function run(name: string, job: () => Promise<string>) {
    if (busy) return;
    setBusy(name); setMsg(null);
    try { setMsg({ ok: true, text: await job() }); } catch (e) { setMsg({ ok: false, text: (e as Error).message || t("Could not save. Please try again.") }); }
    finally { setBusy(""); }
  }

  const csv = () => run("csv", async () => {
    const rows = (await loadTx(from, to)).reverse();
    const head = ["Date", "Time", "Type", "Amount", "Category", "Subcategory", "Account", "To account", "Payment method", "Note"];
    const lines = rows.map((x) => [x.date, x.time ?? "", x.type, x.amount.toFixed(2), catName(x), subName(x), m.account(x.account_id)?.name ?? "",
      m.account(x.to_account)?.name ?? "", methodLabel(x.method) ?? "", x.note ?? ""].map(csvCell).join(","));
    // BOM so Excel opens ₹ and Tamil text correctly.
    saveBlob(new Blob(["﻿" + [head.join(","), ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" }), `money-${from}-to-${to}.csv`);
    return t("{n} entries saved to your downloads.", { n: rows.length });
  });

  const pdf = () => run("pdf", async () => {
    const [y, mo] = month.split("-").map(Number);
    const start = `${month}-01`, end = toISODate(new Date(y, mo, 0));
    const rows = await loadTx(start, end);
    const sum = (k: Tx["type"]) => rows.filter((x) => x.type === k).reduce((a, x) => a + x.amount, 0);
    const inc = sum("income"), out = sum("expense");
    const byCat = new Map<string, number>();
    rows.filter((x) => x.type === "expense").forEach((x) => byCat.set(x.category ?? "", (byCat.get(x.category ?? "") ?? 0) + x.amount));
    const top = [...byCat.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
    const byAcc = new Map<string, [number, number]>();
    rows.forEach((x) => {
      if (x.type === "transfer") return;
      const k = m.account(x.account_id)?.name ?? t("No account");
      const v = byAcc.get(k) ?? [0, 0];
      if (x.type === "income") v[0] += x.amount; else v[1] += x.amount;
      byAcc.set(k, v);
    });
    const label = new Date(start + "T00:00").toLocaleDateString(locale(), { month: "long", year: "numeric" });
    const doc: ReportDoc = {
      app: "My Life Planner", title: t("Money report"), period: label, footer: t("Made with My Life Planner"),
      sections: [
        { type: "tiles", items: [{ value: inr(inc), label: t("Income") }, { value: inr(out), label: t("Spent") }, { value: inr(inc - out), label: inc - out < 0 ? t("Overspent") : t("Saved") }] },
        { type: "rows", title: t("Where it went"), right: inr(out), empty: t("No spending in this period."),
          rows: top.map(([c, v]) => ({ label: `${m.catEmoji("expense", c)} ${m.catLabel("expense", c)}`, right: inr(v), pct: out ? (v / out) * 100 : 0, color: m.catColor("expense", c) })) },
        { type: "grid", title: t("Accounts"), empty: t("No entries here."),
          items: [...byAcc.entries()].map(([k, [i, o]]) => ({ value: `+${inr(i)} / −${inr(o)}`, label: k })) },
        { type: "text", title: t("Entries"), lines: [t("{n} entries", { n: rows.length }), t("Biggest expense: {x}", { x: inr(Math.max(0, ...rows.filter((x) => x.type === "expense").map((x) => x.amount))) })] },
      ],
    };
    saveBlob(await canvasToPdf(await renderReport(doc)), `money-${month}.pdf`);
    return t("PDF saved to your downloads.");
  });

  const backup = () => run("backup", async () => {
    const db = createClient();
    const out: Record<string, unknown[]> = {};
    for (const { table } of BACKUP) {
      const { data, error } = await db.from(table).select("*").limit(50000);
      if (error) throw new Error(error.message);
      out[table] = data ?? [];
    }
    const file = { kind: BACKUP_KIND, version: 1, made: new Date().toISOString(), tables: out };
    saveBlob(new Blob([JSON.stringify(file)], { type: "application/json" }), `money-backup-${todayISO()}.json`);
    return t("Backup saved to your downloads. Keep it safe.");
  });

  const restore = (f: File) => run("restore", async () => {
    let file: { kind?: string; version?: number; tables?: Record<string, Record<string, unknown>[]> };
    try { file = JSON.parse(await f.text()); } catch { throw new Error(t("This is not a money backup file.")); }
    if (file.kind !== BACKUP_KIND || file.version !== 1 || !file.tables) throw new Error(t("This is not a money backup file."));
    const n = Object.values(file.tables).reduce((a, r) => a + (Array.isArray(r) ? r.length : 0), 0);
    if (!(await confirm({ title: t("Restore this backup?"), text: t("{n} rows. Missing entries come back and matching ones are set to the backup. Nothing else is deleted.", { n }) }))) return t("Restore cancelled.");
    const db = createClient();
    for (const { table, key } of BACKUP) {
      // user_id is left out so every row is saved as you.
      let rows = (file.tables[table] ?? []).map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => k !== "user_id")));
      // Main categories before their subcategories.
      if (table === "money_categories") rows = [...rows.filter((r) => !r.parent_id), ...rows.filter((r) => r.parent_id)];
      for (let i = 0; i < rows.length; i += 500) {
        const part = rows.slice(i, i + 500);
        const { error } = table === "money_settings" ? await db.from(table).update(part[0] ?? {}).not("user_id", "is", null)
          : await db.from(table).upsert(part, { onConflict: key === "id" ? "id" : key });
        if (error) throw new Error(`${table}: ${error.message}`);
      }
    }
    await m.reload();
    return t("Backup restored.");
  });

  const btn = "tap min-h-12 rounded-2xl font-bold px-4 disabled:opacity-60";
  return (
    <Sheet open title={t("Export & backup")} onClose={onClose}>
      <div className="flex flex-col gap-5">
        <section className="flex flex-col gap-2">
          <h3 className="font-bold">{t("Monthly report (PDF)")}</h3>
          <div className="flex gap-2">
            <input type="month" value={month} max={todayISO().slice(0, 7)} onChange={(e) => e.target.value && setMonth(e.target.value)} aria-label={t("Month")} className={`${field} flex-1`} />
            <button onClick={pdf} disabled={!!busy} className={`${btn} bg-brand text-white`}>{busy === "pdf" ? t("Preparing…") : t("Save PDF")}</button>
          </div>
        </section>
        <section className="flex flex-col gap-2">
          <h3 className="font-bold">{t("All entries (Excel / CSV)")}</h3>
          <p className="text-xs text-muted">{periodLabel({ kind: "custom", from, to })}</p>
          <div className="grid grid-cols-2 gap-2">
            <label className={labelCls}>{t("From")}<input type="date" value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} className={field} /></label>
            <label className={labelCls}>{t("To")}<input type="date" value={to} min={from} onChange={(e) => e.target.value && setTo(e.target.value)} className={field} /></label>
          </div>
          <button onClick={csv} disabled={!!busy} className={`${btn} bg-segment`}>{busy === "csv" ? t("Preparing…") : t("Save CSV (opens in Excel)")}</button>
        </section>
        <section className="flex flex-col gap-2">
          <h3 className="font-bold">{t("Backup")}</h3>
          <p className="text-xs text-muted">{t("One file with all your money data: accounts, entries, categories, budgets, bills, loans and savings.")}</p>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={backup} disabled={!!busy} className={`${btn} bg-segment`}>{busy === "backup" ? t("Preparing…") : t("Save backup")}</button>
            <label className={`${btn} bg-segment grid place-items-center cursor-pointer text-center`}>
              {busy === "restore" ? t("Restoring…") : t("Restore")}
              <input type="file" accept="application/json,.json" className="sr-only" disabled={!!busy}
                onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) restore(f); }} />
            </label>
          </div>
        </section>
        {msg && <p role={msg.ok ? "status" : "alert"} className={`text-sm font-semibold ${msg.ok ? "text-good-ink" : "text-bad"}`}>{msg.text}</p>}
      </div>
    </Sheet>
  );
}
