"use client";

import { useEffect } from "react";

/** What changed, so screens that show it can reload (e.g. an expense added from the ➕ menu). */
export type DataKind = "tasks" | "habits" | "goals" | "health" | "money";
const EVENT = "mlp-data";

export function emitChange(kind: DataKind) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: kind }));
}

export function useOnChange(kind: DataKind, fn: () => void) {
  useEffect(() => {
    const h = (e: Event) => { if ((e as CustomEvent).detail === kind) fn(); };
    window.addEventListener(EVENT, h);
    return () => window.removeEventListener(EVENT, h);
  }, [kind, fn]);
}

/** Open the ➕ menu, or one of its sheets directly. */
export type AddWhat = "menu" | "task" | "habit" | "expense" | "water";
export function openAdd(what: AddWhat = "menu", category?: string) {
  window.dispatchEvent(new CustomEvent("mlp-add", { detail: { what, category } }));
}
