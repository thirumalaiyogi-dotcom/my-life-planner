"use client";

import { t } from "@/lib/t";

/** Translate a label that may start with an emoji, e.g. "💧 Water (glasses)". */
function tl(label: string) {
  const m = label.match(/^(\p{Extended_Pictographic}\S*)\s+(.*)$/u);
  return m ? `${m[1]} ${t(m[2])}` : t(label);
}

export function Counter({ label, value, onChange, step = 1, max, suffix }: {
  label: string; value: number; onChange: (v: number) => void; step?: number; max?: number; suffix?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 min-h-12">
      <span className="font-semibold">{tl(label)}</span>
      <div className="flex items-center gap-1">
        <button type="button" onClick={() => onChange(Math.max(0, value - step))} disabled={value <= 0} aria-label={t("Decrease {x}", { x: tl(label) })}
          className="size-12 rounded-2xl border-2 border-check bg-surface text-brand font-bold text-lg disabled:opacity-40">−</button>
        <span className="min-w-16 text-center font-bold">{value}{suffix ? ` ${t(suffix)}` : ""}</span>
        <button type="button" onClick={() => onChange(max ? Math.min(max, value + step) : value + step)} aria-label={t("Increase {x}", { x: tl(label) })}
          className="size-12 rounded-2xl bg-brand text-white font-bold text-lg">+</button>
      </div>
    </div>
  );
}

export function NumberField({ label, value, onChange, onCommit, suffix, step = 1, max }: {
  label: string; value: number; onChange: (v: number) => void; onCommit: () => void; suffix?: string; step?: number; max?: number;
}) {
  return (
    <label className="flex items-center justify-between gap-3 min-h-12">
      <span className="font-semibold">{tl(label)}</span>
      <span className="flex items-center gap-2">
        <input type="number" inputMode="decimal" min={0} max={max} step={step} value={value || ""} placeholder="0"
          onChange={(e) => onChange(Number(e.target.value) || 0)} onBlur={onCommit}
          className="w-24 h-12 rounded-xl border border-line px-3 text-right font-bold" />
        {suffix && <span className="text-sm text-muted w-10">{t(suffix)}</span>}
      </span>
    </label>
  );
}

export function TextField({ label, value, onChange, onCommit, placeholder, multiline }: {
  label: string; value: string; onChange: (v: string) => void; onCommit: () => void; placeholder?: string; multiline?: boolean;
}) {
  const cls = "w-full rounded-xl border border-line px-3 py-2.5 font-normal";
  return (
    <label className="flex flex-col gap-1.5 text-sm font-semibold">
      {tl(label)}
      {multiline ? (
        <textarea rows={3} value={value} placeholder={placeholder && t(placeholder)} onChange={(e) => onChange(e.target.value)} onBlur={onCommit} className={`${cls} resize-y text-base`} />
      ) : (
        <input value={value} placeholder={placeholder && t(placeholder)} onChange={(e) => onChange(e.target.value)} onBlur={onCommit} className={`${cls} h-12 text-base`} />
      )}
    </label>
  );
}

export function SaveStatus({ status }: { status: "idle" | "saving" | "saved" | "error" }) {
  const text = t({ idle: "", saving: "Saving…", saved: "Saved", error: "Could not save. Check your connection." }[status]);
  return <span className={`text-xs ${status === "error" ? "text-bad" : "text-muted"}`} aria-live="polite">{text}</span>;
}

export function MoreButton({ open, onClick, hint }: { open: boolean; onClick: () => void; hint?: string }) {
  return (
    <button type="button" onClick={onClick} aria-expanded={open}
      className="min-h-14 rounded-2xl border-2 border-dashed border-check text-brand font-bold flex flex-col items-center justify-center py-2">
      {open ? t("Show less") : t("+ Add more")}
      {!open && hint && <span className="text-xs text-muted font-medium">{t(hint)}</span>}
    </button>
  );
}
