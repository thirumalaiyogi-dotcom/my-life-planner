"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useConfirm } from "@/components/Confirm";
import { Card } from "@/components/ui";
import { usePro } from "@/lib/pro";
import { t } from "@/lib/t";

// Every table that holds this person's app data (rows are limited to their own by RLS).
const TABLES = [
  "profiles", "tasks", "habits", "habit_logs", "goals", "important_dates", "health_logs", "growth_logs",
  "expenses", "incomes", "expense_categories", "budgets", "savings_goals", "money_accounts", "money_categories",
  "money_category_budgets", "money_settings", "money_schedules", "money_loans", "money_loan_payments", "money_transfers",
  "reminder_settings", "purchases",
] as const;

/** Settings: download everything as one JSON file, or delete the account for good. */
export default function YourData() {
  const confirm = useConfirm();
  const router = useRouter();
  const pro = usePro();
  const [busy, setBusy] = useState<"" | "export" | "delete">("");
  const [asking, setAsking] = useState(false);
  const [word, setWord] = useState("");
  const [msg, setMsg] = useState("");

  async function download() {
    setBusy("export"); setMsg("");
    const s = createClient();
    const { data: u } = await s.auth.getUser();
    const out: Record<string, unknown> = { app: "My Life Planner", exported_at: new Date().toISOString(), email: u.user?.email ?? null };
    for (const tb of TABLES) {
      const { data, error } = await s.from(tb).select("*");
      out[tb] = error ? { error: error.message } : data;
    }
    const blob = new Blob([JSON.stringify(out, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `my-life-planner-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    setBusy("");
  }

  async function remove() {
    if (word.trim().toUpperCase() !== "DELETE") return;
    if (!(await confirm({ title: t("Delete your account?"), text: t("All your tasks, habits, goals, health and money entries will be deleted. This cannot be undone."), confirm: t("Delete forever"), danger: true }))) return;
    setBusy("delete"); setMsg("");
    const s = createClient();
    const { data, error } = await s.functions.invoke("delete-account", { body: { confirm: "DELETE" } });
    if (error || !data?.deleted) { setBusy(""); setMsg(t("Could not delete. Please try again.")); return; }
    await s.auth.signOut().catch(() => {});
    navigator.serviceWorker?.controller?.postMessage("clear-data");
    try { Object.keys(localStorage).filter((k) => k.startsWith("mlp-") && k !== "mlp-lang" && k !== "mlp-theme").forEach((k) => localStorage.removeItem(k)); } catch {}
    router.replace("/login");
    router.refresh();
  }

  return (
    <Card className="mb-3 flex flex-col gap-3">
      <h2 className="card-title">{t("Your data")}</h2>
      <p className="text-sm text-muted">{t("Download a copy of everything you saved, as one file.")}</p>
      <button type="button" onClick={download} disabled={!!busy}
        className="tap h-12 rounded-full bg-field ring-2 ring-[color:var(--outline)] font-bold disabled:opacity-60">
        {busy === "export" ? t("Preparing…") : `⬇️ ${t("Download my data")}`}
      </button>

      <div className="border-t-2 border-dashed border-line pt-3 flex flex-col gap-3">
        {!asking ? (
          <button type="button" onClick={() => setAsking(true)} className="tap self-start min-h-12 text-sm font-bold text-bad underline underline-offset-4">
            {t("Delete my account")}
          </button>
        ) : (
          <>
            <p className="text-sm font-semibold rounded-2xl bg-[#ffd9d4] ring-2 ring-[#111] p-3 text-[#111]">
              {t("This deletes your account and all your data forever.")}{pro ? " " + t("Your ₹99 Pro will also end, and it cannot be moved to a new account.") : ""}
              {" "}{t("Download your data first if you want a copy.")}
            </p>
            <label className="flex flex-col gap-1 text-sm font-semibold">{t("Type DELETE to confirm")}
              <input value={word} onChange={(e) => setWord(e.target.value)} autoCapitalize="characters" autoComplete="off"
                className="h-12 rounded-xl px-3 font-normal outline-none focus:ring-4 focus:ring-mustard/50" />
            </label>
            <div className="flex gap-2">
              <button type="button" onClick={() => { setAsking(false); setWord(""); }} className="tap flex-1 h-12 rounded-full ring-2 ring-[color:var(--outline)] font-bold">{t("Cancel")}</button>
              <button type="button" onClick={remove} disabled={word.trim().toUpperCase() !== "DELETE" || !!busy}
                className="tap flex-1 h-12 rounded-full bg-[#ff8a7a] text-[#111] ring-2 ring-[#111] font-bold disabled:opacity-50">
                {busy === "delete" ? t("Deleting…") : t("Delete forever")}
              </button>
            </div>
          </>
        )}
        {msg && <p role="alert" className="text-sm font-semibold">{msg}</p>}
      </div>
    </Card>
  );
}
