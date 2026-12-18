"use client";

import { createContext, useCallback, useContext, useRef, useState } from "react";

type Action = { label: string; run: () => void };
type Toast = { id: number; text: string; tone: "success" | "info"; action?: Action };
type Show = (text: string, tone?: Toast["tone"], action?: Action) => void;
const ToastCtx = createContext<Show>(() => {});

export function useToast() {
  return useContext(ToastCtx);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const show = useCallback<Show>((text, tone = "success", action) => {
    const id = nextId.current++;
    setToasts((t) => [...t.slice(-2), { id, text, tone, action }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), action ? 6000 : 2600);
  }, []);

  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div aria-live="polite" className="fixed inset-x-0 bottom-24 md:bottom-8 z-[80] flex flex-col items-center gap-2 pointer-events-none px-4">
        {toasts.map((t) => (
          <div key={t.id}
            className={`toast-in pointer-events-auto rounded-full pl-2 ${t.action ? "pr-1.5 py-1.5" : "pr-5 py-2"} text-sm font-bold shadow-card flex items-center gap-3 max-w-md bg-surface text-ink`}>
            <span className={`size-8 shrink-0 rounded-full ring-2 ring-[#111] text-[#111] grid place-items-center text-sm font-black ${t.tone === "success" ? "bg-[#9be27a]" : "bg-mustard"}`} aria-hidden="true">{t.tone === "success" ? "✓" : "i"}</span>
            <span className="min-w-0">{t.text}</span>
            {t.action && (
              <button onClick={() => { t.action!.run(); setToasts((all) => all.filter((x) => x.id !== t.id)); }}
                className="tap shrink-0 h-11 px-4 rounded-full font-extrabold underline underline-offset-4 decoration-2 decoration-[#4cc35a]">{t.action.label}</button>
            )}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
