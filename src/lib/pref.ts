"use client";

import { useSyncExternalStore } from "react";

/** A small on/off setting kept on this device, shared live between components. */
const EVENT = "mlp-pref";
function subscribe(fn: () => void) {
  window.addEventListener(EVENT, fn); window.addEventListener("storage", fn);
  return () => { window.removeEventListener(EVENT, fn); window.removeEventListener("storage", fn); };
}
export function useFlag(key: string, fallback: boolean) {
  return useSyncExternalStore(subscribe, () => {
    try { const v = localStorage.getItem(key); return v == null ? fallback : v === "1"; } catch { return fallback; }
  }, () => fallback);
}
export function setFlag(key: string, on: boolean) {
  try { localStorage.setItem(key, on ? "1" : "0"); } catch {}
  window.dispatchEvent(new Event(EVENT));
}
