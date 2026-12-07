"use client";

import { useState } from "react";

/** Remembers whether the user opened the extra fields on a Track tab. */
export function useMore(key: string): [boolean, () => void] {
  const k = `mlp-more-${key}`;
  const [open, setOpen] = useState(() => {
    try { return localStorage.getItem(k) === "1"; } catch { return false; }
  });
  const toggle = () => setOpen((o) => {
    try { localStorage.setItem(k, o ? "0" : "1"); } catch {}
    return !o;
  });
  return [open, toggle];
}
