import { createClient } from "@/lib/supabase/client";
import { inr } from "@/lib/money";
import { t } from "@/lib/t";

/**
 * After an expense is saved: has it pushed this month's budget, its category budget, or today's
 * limit past the alert level or over? Returns one short warning (the most serious), or null.
 */
export async function budgetAlert(opts: { date: string; category: string; catLabel: string; alertPct: number; dailyLimit: number | null; catBudget?: number }) {
  const s = createClient();
  const month = opts.date.slice(0, 7);
  const [y, m] = month.split("-").map(Number);
  const end = `${month}-${String(new Date(y, m, 0).getDate()).padStart(2, "0")}`;
  const [{ data: rows }, { data: b }] = await Promise.all([
    s.from("expenses").select("amount,category,spent_on").gte("spent_on", `${month}-01`).lte("spent_on", end),
    s.from("budgets").select("amount").eq("month", `${month}-01`).maybeSingle(),
  ]);
  const list = (rows ?? []).map((r) => ({ ...r, amount: Number(r.amount) }));
  const monthSpent = list.reduce((a, r) => a + r.amount, 0);
  const catSpent = list.filter((r) => r.category === opts.category).reduce((a, r) => a + r.amount, 0);
  const daySpent = list.filter((r) => r.spent_on === opts.date).reduce((a, r) => a + r.amount, 0);
  const budget = Number(b?.amount ?? 0);
  if (budget > 0 && monthSpent > budget) return t("Over this month's budget by {x}", { x: inr(monthSpent - budget) });
  if (opts.catBudget && catSpent > opts.catBudget) return t("{c}: over budget by {x}", { c: opts.catLabel, x: inr(catSpent - opts.catBudget) });
  if (opts.dailyLimit && daySpent > opts.dailyLimit) return t("Today's spending is over your daily limit ({x})", { x: inr(opts.dailyLimit) });
  if (budget > 0 && monthSpent >= (budget * opts.alertPct) / 100) return t("{n}% of this month's budget used", { n: Math.round((monthSpent / budget) * 100) });
  if (opts.catBudget && catSpent >= (opts.catBudget * opts.alertPct) / 100) return t("{c}: {n}% of budget used", { c: opts.catLabel, n: Math.round((catSpent / opts.catBudget) * 100) });
  return null;
}
