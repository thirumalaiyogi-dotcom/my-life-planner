"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { t } from "@/lib/t";
import Icon from "./Icon";
import { haptic } from "@/lib/haptic";

/** Bottom sheet (centred dialog on wide screens) for editing one item. Drag the top bar down to close it. */
export default function Sheet({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; dy: number } | null>(null);
  // Keep the latest onClose without re-running the open effect (which would move focus on every re-render).
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);
  useEffect(() => {
    if (!open) return;
    box.current?.querySelector<HTMLElement>("input,select,textarea,button")?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeRef.current(); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open]);
  if (!open) return null;

  const move = (dy: number, animate = false) => {
    const el = box.current; if (!el) return;
    el.style.transition = animate ? "transform 260ms cubic-bezier(0.32, 0.72, 0, 1)" : "none";
    el.style.transform = dy > 0 ? `translateY(${dy}px)` : "";
  };
  const onDown = (e: React.PointerEvent) => {
    if (window.innerWidth >= 640) return;
    drag.current = { y: e.clientY, dy: 0 };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    drag.current.dy = Math.max(0, e.clientY - drag.current.y);
    move(drag.current.dy);
  };
  const onUp = () => {
    const d = drag.current; drag.current = null;
    if (!d) return;
    if (d.dy > 110) { move(window.innerHeight, true); setTimeout(onClose, 200); } else move(0, true);
  };

  // Portal to <body> so the sheet sits above the bottom bar (page transitions create a stacking context).
  return createPortal(
    <div className="backdrop-in fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4 bg-black/45 backdrop-blur-[2px]" onClick={onClose}>
      <div ref={box} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className="sheet-in w-full sm:max-w-md max-h-[92dvh] overflow-y-auto overscroll-contain bg-surface rounded-t-[28px] sm:rounded-3xl px-5 pt-2 sm:pt-5 flex flex-col gap-4 ring-[3px] ring-[color:var(--outline)] sm:shadow-[6px_6px_0_var(--hard)] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="sticky top-0 z-10 -mx-5 -mt-2 sm:-mt-5 px-5 pt-2 sm:pt-5 pb-1 bg-surface touch-none cursor-grab sm:cursor-auto sm:touch-auto"
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <div className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-ink sm:hidden" aria-hidden="true" />
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold">{title}</h2>
            <button type="button" onClick={onClose} onPointerDown={(e) => e.stopPropagation()} aria-label={t("Close")} className="tap size-11 -mr-1 rounded-full grid place-items-center text-ink ring-2 ring-[color:var(--outline)] bg-field">
              <Icon name="close" size={20} stroke={2.4} />
            </button>
          </div>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

export const field = "h-12 w-full rounded-xl border border-line bg-surface px-3 outline-none transition-colors focus:border-brand focus:ring-4 focus:ring-brand/15";
export const labelCls = "flex flex-col gap-1.5 text-sm font-semibold";

/** Pill buttons for choosing one value. */
export function Pills<T extends string | number>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map(([k, l]) => (
        <button key={String(k)} type="button" role="radio" aria-checked={value === k} onClick={() => { haptic("select"); onChange(k); }}
          className={`tap min-h-12 px-3.5 rounded-full text-sm font-semibold ${value === k ? "bg-mustard text-[#111] font-bold ring-[2.5px] ring-[color:var(--outline)] shadow-[3px_3px_0_var(--hard)]" : "bg-field text-ink ring-2 ring-[color:var(--outline)]/70"}`}>{l}</button>
      ))}
    </div>
  );
}
