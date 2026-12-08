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
            className={`toast-in pointer-events-auto rounded-2xl pl-4 ${t.action ? "pr-1.5 py-1.5" : "pr-4 py-3"} text-sm font-semibold shadow-[0_8px_24px_rgba(30,27,75,0.18)] flex items-center gap-3 max-w-md
              ${t.tone === "success" ? "bg-toast text-white" : "bg-surface text-ink"}`}>
            <span className="min-w-0">{t.text}</span>
            {t.action && (
              <button onClick={() => { t.action!.run(); setToasts((all) => all.filter((x) => x.id !== t.id)); }}
                className="tap shrink-0 h-10 px-4 rounded-xl bg-white/15 font-extrabold text-[#c9c2ff]">{t.action.label}</button>
            )}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
