"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { t } from "@/lib/t";

type Ask = { title: string; text?: string; confirm?: string; danger?: boolean };
const Ctx = createContext<(a: Ask) => Promise<boolean>>(async () => true);

/** `const confirm = useConfirm(); if (await confirm({ title })) …` */
export function useConfirm() {
  return useContext(Ctx);
}

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [ask, setAsk] = useState<Ask | null>(null);
  const resolver = useRef<(v: boolean) => void>(() => {});
  const okRef = useRef<HTMLButtonElement>(null);

  const confirm = useCallback((a: Ask) => new Promise<boolean>((resolve) => {
    resolver.current = resolve;
    setAsk(a);
  }), []);

  function close(v: boolean) {
    resolver.current(v);
    setAsk(null);
  }

  useEffect(() => {
    if (!ask) return;
    okRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ask]);

  return (
    <Ctx.Provider value={confirm}>
      {children}
      {ask && (
        <div className="backdrop-in fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]" onClick={() => close(false)}>
          <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" onClick={(e) => e.stopPropagation()}
            className="dialog-in w-full max-w-sm bg-surface rounded-3xl p-5 flex flex-col gap-4 shadow-float mb-[env(safe-area-inset-bottom)]">
            <div>
              <h2 id="confirm-title" className="font-display text-xl font-extrabold">{ask.title}</h2>
              {ask.text && <p className="text-sm text-muted mt-1">{ask.text}</p>}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => close(false)} className="tap h-12 rounded-full bg-field ring-2 ring-[color:var(--outline)] font-bold">{t("Cancel")}</button>
              <button ref={okRef} onClick={() => close(true)}
                className={`tap h-12 rounded-full font-bold ${ask.danger === false ? "bg-brand" : "bg-[#ff6b5e] text-[#111] shadow-card"}`}>
                {ask.confirm ?? t("Delete")}
              </button>
            </div>
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}
