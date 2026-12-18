"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { setFlag, useFlag } from "@/lib/pref";

/** Free plan limits. ₹99 (one time) removes them and opens Money, Reports, status card and badges. */
export const FREE_LIMIT = { habits: 3, goals: 3 } as const;
const KEY = "mlp-pro";

let checked = false;
/** Reads profiles.has_access once per app start and keeps a copy on the device (no flicker next time). */
export function refreshPro() {
  return createClient().from("profiles").select("has_access").maybeSingle().then(({ data, error }) => {
    if (!error && data) { setFlag(KEY, !!data.has_access); return !!data.has_access; }
    try { return localStorage.getItem(KEY) === "1"; } catch { return false; }
  });
}

export function usePro() {
  const pro = useFlag(KEY, false);
  useEffect(() => { if (!checked) { checked = true; refreshPro(); } }, []);
  return pro;
}

export function markPro() { setFlag(KEY, true); }

/** Free users can keep up to FREE_LIMIT[kind] items; returns false (and opens the unlock screen) when full. */
export async function withinFreeLimit(kind: keyof typeof FREE_LIMIT, adding = 1) {
  const pro = await refreshPro();
  if (pro) return true;
  const q = createClient().from(kind).select("id", { count: "exact", head: true });
  const { count } = kind === "habits" ? await q.eq("archived", false) : await q;
  if ((count ?? 0) + adding <= FREE_LIMIT[kind]) return true;
  window.location.assign(`/unlock?from=${kind}`);
  return false;
}
