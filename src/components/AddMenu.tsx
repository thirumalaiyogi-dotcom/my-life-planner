"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Sheet from "./Sheet";
import QuickAdd from "./QuickAdd";
import { useToast } from "./Toast";
import { MoneyProvider, useMoney } from "@/hooks/useMoney";
import TxSheet from "./money/TxSheet";
import { budgetAlert } from "./money/alerts";
import { emitChange, openAdd, type AddWhat } from "@/lib/events";
import { refreshPro } from "@/lib/pro";
import { todayISO } from "@/lib/dates";
import { inr2, type Tx } from "@/lib/money";
import { haptic } from "@/lib/haptic";
import { WATER_GOAL } from "./HomeCards";
import { t } from "@/lib/t";

/** +1 glass of water for today, without touching the other health numbers. */
export async function addWater(): Promise<number | null> {
  const s = createClient();
  const today = todayISO();
  const { data } = await s.from("health_logs").select("water_glasses").eq("log_date", today).maybeSingle();
  const next = Math.min(50, (Number(data?.water_glasses) || 0) + 1);
  const { data: u } = await s.auth.getUser();
  if (!u.user) return null;
  const { error } = await s.from("health_logs").upsert({ user_id: u.user.id, log_date: today, water_glasses: next }, { onConflict: "user_id,log_date" });
  if (error) return null;
  emitChange("health");
  return next;
}

/** Quick expense: the normal money sheet, opened on "Expense" (and a category when one was tapped). */
function ExpenseAdd({ cat, onClose }: { cat?: string; onClose: () => void }) {
  const m = useMoney();
  const toast = useToast();
  async function saved(tx: Omit<Tx, "id">, isNew: boolean) {
    emitChange("money");
    if (!isNew) return;
    toast(t("Added {x} · {c}", { x: inr2(tx.amount), c: m.catLabel("expense", tx.category, tx.subcategory) }));
    if (tx.category) {
      const warn = await budgetAlert({ date: tx.date, category: tx.category, catLabel: m.catLabel("expense", tx.category),
        alertPct: m.settings.alert_pct, dailyLimit: m.settings.daily_limit, catBudget: m.catBudgets[tx.category] });
      if (warn) toast(`⚠️ ${warn}`, "info");
    }
  }
  if (!m.ready) return null;
  return <TxSheet startType="expense" startCat={cat} onClose={onClose} onSaved={saved} />;
}

const TILES: [Exclude<AddWhat, "menu">, string, string, string][] = [
  ["task", "✅", "Task", "#a8dcff"],
  ["expense", "₹", "Expense", "#ff8a7a"],
  ["habit", "🔁", "Habit", "#d9c4ff"],
  ["water", "💧", "Water +1", "#a5ecd7"],
];

/**
 * One place to add anything: the centre ➕ in the bottom bar (and app-icon shortcuts, `/?add=expense`)
 * open this. Task and habit use the QuickAdd sheets; expense uses the money sheet; water is one tap.
 */
export default function AddMenu() {
  const [menu, setMenu] = useState(false);
  const [expense, setExpense] = useState<{ cat?: string } | null>(null);
  const toast = useToast();
  const router = useRouter();

  async function run(what: AddWhat, cat?: string) {
    setMenu(false);
    if (what === "menu") { haptic("tap"); setMenu(true); return; }
    if (what === "task" || what === "habit") { window.dispatchEvent(new CustomEvent("mlp-quickadd", { detail: what })); return; }
    if (what === "water") {
      const n = await addWater();
      if (n == null) { toast(t("Could not save. Check your internet."), "info"); return; }
      haptic("success");
      toast(`💧 ${t("Water")} ${n}/${WATER_GOAL}`);
      return;
    }
    if (!(await refreshPro())) { router.push("/unlock?from=money"); return; }
    setExpense({ cat });
  }

  useEffect(() => {
    const h = (e: Event) => { const d = (e as CustomEvent<{ what: AddWhat; category?: string }>).detail; run(d?.what ?? "menu", d?.category); };
    window.addEventListener("mlp-add", h);
    return () => window.removeEventListener("mlp-add", h);
  });

  // App-icon shortcuts open the app at /?add=expense (or task, water).
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const what = p.get("add");
    if (!what || !["task", "habit", "expense", "water", "menu"].includes(what)) return;
    p.delete("add");
    const q = p.toString();
    window.history.replaceState(null, "", window.location.pathname + (q ? `?${q}` : ""));
    const id = window.setTimeout(() => openAdd(what as AddWhat), 400);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <>
      <QuickAdd onTaskAdded={() => emitChange("tasks")} onHabitAdded={() => emitChange("habits")} />
      <Sheet open={menu} title={t("What do you want to add?")} onClose={() => setMenu(false)}>
        <div className="grid grid-cols-2 gap-3 pb-2">
          {TILES.map(([what, emoji, label, bg]) => (
            <button key={what} type="button" onClick={() => run(what)}
              className="tap min-h-28 rounded-3xl shadow-card flex flex-col items-center justify-center gap-1.5 text-[#111] px-2" style={{ background: bg }}>
              <span className="text-4xl leading-none font-number" aria-hidden="true">{emoji}</span>
              <span className="text-base font-bold font-display text-center leading-tight">{t(label)}</span>
            </button>
          ))}
        </div>
      </Sheet>
      {expense && <MoneyProvider><ExpenseAdd cat={expense.cat} onClose={() => setExpense(null)} /></MoneyProvider>}
    </>
  );
}
