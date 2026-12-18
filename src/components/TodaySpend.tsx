"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { todayISO } from "@/lib/dates";
import { inr } from "@/lib/money";
import { openAdd, useOnChange } from "@/lib/events";
import { usePro } from "@/lib/pro";
import { haptic } from "@/lib/haptic";
import { Card } from "./ui";
import { t } from "@/lib/t";

type Chip = { name: string; label: string | null; emoji: string };
/** Most people spend on these every day; the person's own categories are used when these are gone. */
const COMMON = ["Food", "Transport", "Shopping"];

/** Home card: today's spending and three category chips. Tap a chip, type the amount, done (2 taps). */
export default function TodaySpend() {
  const pro = usePro();
  const [total, setTotal] = useState<number | null>(null);
  const [chips, setChips] = useState<Chip[]>([]);
  const [ver, setVer] = useState(0);
  const bump = useCallback(() => setVer((v) => v + 1), []);
  useOnChange("money", bump);

  useEffect(() => {
    if (!pro) return;
    let alive = true;
    const s = createClient();
    Promise.all([
      s.from("expenses").select("amount").eq("spent_on", todayISO()),
      s.from("money_categories").select("name,label,emoji").eq("kind", "expense").is("parent_id", null).order("sort"),
    ]).then(([e, c]) => {
      if (!alive) return;
      setTotal((e.data ?? []).reduce((a, x) => a + Number(x.amount || 0), 0));
      const all = (c.data ?? []) as Chip[];
      const pick = COMMON.map((n) => all.find((x) => x.name === n)).filter((x): x is Chip => !!x);
      for (const x of all) if (pick.length < 3 && !pick.includes(x)) pick.push(x);
      setChips(pick.length ? pick : COMMON.map((n, i) => ({ name: n, label: null, emoji: ["🍛", "⛽", "🛍️"][i] })));
    });
    return () => { alive = false; };
  }, [pro, ver]);

  const chip = "tap shrink-0 min-h-12 px-3.5 rounded-full bg-[var(--field)] ring-2 ring-[color:var(--outline)] text-[14px] font-bold flex items-center gap-1.5 whitespace-nowrap";

  if (!pro) return (
    <Link href="/unlock?from=money" className="tap mt-3 rounded-3xl shadow-card bg-[#ffd9d4] text-[#111] px-4 py-3 flex items-center gap-3">
      <span className="text-2xl" aria-hidden="true">₹</span>
      <span className="flex-1 min-w-0">
        <span className="block font-bold font-display leading-tight">{t("Today's spending")}</span>
        <span className="block text-[13px] font-semibold leading-snug">{t("Track every rupee with Pro (₹99 once)")}</span>
      </span>
      <span aria-hidden="true">🔒</span>
    </Link>
  );

  return (
    <Card className="mt-3 !px-3 !py-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-bold text-base flex items-center gap-1.5 min-w-0"><span aria-hidden="true">💸</span>{t("Today's spending")}</h2>
        <Link href="/money" className="tap shrink-0 text-sm font-bold min-h-11 px-2 -mr-2 grid place-items-center">{t("See all")} →</Link>
      </div>
      <p className="font-number text-[1.7rem] leading-none tabular-nums mt-0.5 mb-2.5">{total == null ? "…" : inr(total)}</p>
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1 pb-1" role="group" aria-label={t("Add an expense")}>
        {chips.map((c) => (
          <button key={c.name} type="button" onClick={() => { haptic("tap"); openAdd("expense", c.name); }} className={chip}>
            <span aria-hidden="true">{c.emoji}</span>{c.label ?? t(c.name)}
          </button>
        ))}
        <button type="button" onClick={() => openAdd("expense")} className={`${chip} !bg-[#ff8a7a] text-[#111]`} aria-label={t("Add an expense")}>+ {t("Other")}</button>
      </div>
    </Card>
  );
}
