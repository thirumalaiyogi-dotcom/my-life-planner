"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { t } from "@/lib/t";
import { haptic } from "@/lib/haptic";

const KEY = "mlp-tour";
/** Three bubbles on Home, shown once: add → tick → score. Each points at an element with data-tour="…". */
const STEPS: { target: string; title: string; text: string }[] = [
  { target: "add", title: "1. Add", text: "Tap here to add a task (like a call or study time) or a habit (like reading)." },
  { target: "list", title: "2. Tick", text: "Done with something? Tap its circle. That's it!" },
  { target: "ring", title: "3. Your score", text: "This circle fills up as you finish things today. Try to reach 100%!" },
];

function seen() { try { return localStorage.getItem(KEY) === "1"; } catch { return true; } }

function visible(name: string) {
  return [...document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`)].find((el) => el.getBoundingClientRect().width > 0) ?? null;
}

export default function Tour({ ready }: { ready: boolean }) {
  const [step, setStep] = useState<number | null>(null);
  const [rect, setRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    if (!ready || seen()) return;
    const id = setTimeout(() => setStep(0), 700);
    return () => clearTimeout(id);
  }, [ready]);

  const measure = useCallback(() => {
    if (step == null) return;
    const el = visible(STEPS[step].target);
    setRect(el ? el.getBoundingClientRect() : null);
  }, [step]);

  useLayoutEffect(() => {
    if (step == null) return;
    const el = visible(STEPS[step].target);
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
    const id = setTimeout(measure, 400);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, { passive: true });
    return () => { clearTimeout(id); window.removeEventListener("resize", measure); window.removeEventListener("scroll", measure); };
  }, [step, measure]);

  function end() {
    try { localStorage.setItem(KEY, "1"); } catch {}
    setStep(null);
  }
  function next() {
    haptic("tap");
    if (step == null) return;
    if (step >= STEPS.length - 1) end(); else { setRect(null); setStep(step + 1); }
  }

  if (step == null) return null;
  const s = STEPS[step];
  const pad = 8;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const below = rect ? rect.top + rect.height / 2 < vh / 2 : true;
  const bubbleStyle: React.CSSProperties = rect
    ? below ? { top: Math.min(rect.bottom + pad + 14, vh - 220) } : { bottom: Math.max(vh - rect.top + pad + 14, 16) }
    : { top: "40%" };

  return createPortal(
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={t("Quick tour")}>
      {rect ? (
        <div className="absolute rounded-3xl pointer-events-none transition-all duration-300 ring-4 ring-[#ffc93c]"
          style={{ left: rect.left - pad, top: rect.top - pad, width: rect.width + pad * 2, height: rect.height + pad * 2, boxShadow: "0 0 0 9999px rgba(0,0,0,0.62)" }} />
      ) : <div className="absolute inset-0 bg-black/60" />}
      <div className="absolute inset-x-4 mx-auto max-w-sm bg-surface rounded-3xl p-5 shadow-float dialog-in" style={bubbleStyle}>
        <p className="self-start inline-block text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-mustard text-[#111] ring-2 ring-[#111]">{t("Quick tour")} · {step + 1}/{STEPS.length}</p>
        <h2 className="font-display text-xl font-extrabold mt-2">{t(s.title)}</h2>
        <p className="text-[15px] text-ink mt-1 leading-relaxed">{t(s.text)}</p>
        <div className="flex items-center justify-between gap-2 mt-4">
          <button type="button" onClick={end} className="tap min-h-12 px-3 text-sm font-bold underline underline-offset-4 decoration-2">{t("Skip")}</button>
          <button type="button" onClick={next} autoFocus className="tap min-h-12 px-6 rounded-full bg-brand font-bold">
            {step >= STEPS.length - 1 ? t("Let's start!") : t("Next")}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
