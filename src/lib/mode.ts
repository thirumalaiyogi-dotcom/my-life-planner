"use client";

import { useSyncExternalStore } from "react";

/**
 * "Simple" (default) shows 4 tabs and short forms; "full" shows every tab and option up front.
 * Nothing is removed in simple mode: every screen stays one tap away from Profile.
 */
export type AppMode = "simple" | "full";
const KEY = "mlp-mode";
const EVENT = "mlp-mode";

function read(): AppMode {
  try { return localStorage.getItem(KEY) === "full" ? "full" : "simple"; } catch { return "simple"; }
}

function subscribe(fn: () => void) {
  window.addEventListener(EVENT, fn);
  window.addEventListener("storage", fn);
  return () => { window.removeEventListener(EVENT, fn); window.removeEventListener("storage", fn); };
}

export function useAppMode(): AppMode {
  return useSyncExternalStore(subscribe, read, () => "simple");
}

export function setAppMode(m: AppMode) {
  try { localStorage.setItem(KEY, m); } catch {}
  window.dispatchEvent(new Event(EVENT));
}
