"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { t } from "@/lib/t";

/** Bottom sheet (centred dialog on wide screens) for editing one item. */
export default function Sheet({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    box.current?.querySelector<HTMLElement>("input,select,textarea,button")?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  // Portal to <body> so the sheet sits above the bottom bar (page transitions create a stacking context).
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4 bg-black/40" onClick={onClose}>
      <div ref={box} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className="sheet-in w-full sm:max-w-md max-h-[92dvh] overflow-y-auto bg-surface rounded-t-3xl sm:rounded-3xl p-5 flex flex-col gap-4 shadow-card pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold">{title}</h2>
          <button type="button" onClick={onClose} aria-label={t("Close")} className="tap size-10 -mr-2 rounded-full grid place-items-center text-muted hover:bg-segment">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

export const field = "h-12 w-full rounded-xl border border-line bg-surface px-3 outline-none focus:border-brand";
export const labelCls = "flex flex-col gap-1.5 text-sm font-semibold";

/** Pill buttons for choosing one value. */
export function Pills<T extends string | number>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map(([k, l]) => (
        <button key={String(k)} type="button" role="radio" aria-checked={value === k} onClick={() => onChange(k)}
          className={`tap min-h-10 px-3.5 rounded-full text-sm font-semibold ${value === k ? "bg-ink text-canvas" : "bg-segment text-muted"}`}>{l}</button>
      ))}
    </div>
  );
}
