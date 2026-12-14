"use client";

import { useState } from "react";
import Sheet, { field, labelCls } from "@/components/Sheet";
import { t } from "@/lib/t";

export type Saving = { id: string; title: string; target: number; saved: number };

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
