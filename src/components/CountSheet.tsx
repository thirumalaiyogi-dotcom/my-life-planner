"use client";

import { useState } from "react";
import Sheet, { field, labelCls } from "./Sheet";
import { haptic } from "@/lib/haptic";
import { t } from "@/lib/t";

/** Add many at once (e.g. +25 push-ups) or type the exact number, instead of tapping +1 again and again. */
export default function CountSheet({ title, value, target, unit, onSave, onClose }: {
  title: string; value: number; target: number; unit?: string | null; onSave: (v: number) => void; onClose: () => void;
}) {
  const [n, setN] = useState(value);
  const steps = [5, 10, 20, 25, 50, 100].filter((s) => s < target).slice(0, 4);
  const set = (v: number) => { haptic("select"); setN(Math.max(0, Math.round(v))); };
  function save(v = n) {
    haptic(v >= target ? "success" : "tap");
    onSave(v);
    onClose();
  }
  return (
    <Sheet open title={title} onClose={onClose}>
      <p className="text-center">
        <span className={`text-5xl font-extrabold tabular-nums ${n >= target ? "text-good" : ""}`}>{n}</span>
        <span className="text-xl font-bold text-muted"> / {target}{unit ? ` ${unit}` : ""}</span>
      </p>
      <div className="grid grid-cols-4 gap-2">
        {steps.map((s) => (
          <button key={s} type="button" onClick={() => set(n + s)} className="tap h-14 rounded-2xl bg-brand-soft text-brand font-extrabold text-lg">+{s}</button>
        ))}
      </div>
      <button type="button" onClick={() => save(Math.max(n, target))} className="tap h-14 rounded-2xl bg-good-soft text-good font-extrabold text-base">
        {t("I did all {n}", { n: target })}
      </button>
      <label className={labelCls}>{t("Or type the number")}
        <input type="number" inputMode="numeric" min={0} value={n} onChange={(e) => setN(Math.max(0, Number(e.target.value) || 0))} className={`${field} text-lg font-bold`} />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => set(0)} className="tap h-12 rounded-2xl bg-segment font-bold text-muted">{t("Reset to 0")}</button>
        <button type="button" onClick={() => save()} className="tap h-12 rounded-2xl bg-brand text-white font-bold">{t("Save")}</button>
      </div>
    </Sheet>
  );
}
