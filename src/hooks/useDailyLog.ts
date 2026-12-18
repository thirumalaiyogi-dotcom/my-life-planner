"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useOnChange } from "@/lib/events";

/** One row per user per day (health_logs / growth_logs). Saves are upserts on (user_id, log_date). */
export function useDailyLog<T extends Record<string, unknown>>(table: "health_logs" | "growth_logs", date: string, empty: T) {
  const [row, setRow] = useState<T>(empty);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const emptyRef = useRef(empty);
  const rowRef = useRef(empty);
  const [ver, setVer] = useState(0);
  const bump = useCallback(() => setVer((v) => v + 1), []);
  useOnChange("health", bump);

  useEffect(() => {
    let alive = true;
    const cols = Object.keys(emptyRef.current).join(",");
    createClient().from(table).select(cols).eq("log_date", date).maybeSingle().then(({ data }) => {
      if (!alive) return;
      const loaded = { ...emptyRef.current, ...((data as T | null) ?? {}) };
      rowRef.current = loaded;
      setRow(loaded);
      setLoading(false);
      setStatus("idle");
    });
    return () => { alive = false; };
  }, [table, date, ver]);

  /** Change fields locally; pass save=true to also write to the database. */
  const change = useCallback(async (patch: Partial<T>, save = true) => {
    const next = { ...rowRef.current, ...patch };
    rowRef.current = next;
    setRow(next);
    if (!save) return;
    setStatus("saving");
    const { error } = await createClient().from(table).upsert({ ...next, log_date: date }, { onConflict: "user_id,log_date" });
    setStatus(error ? "error" : "saved");
  }, [table, date]);

  const persist = useCallback(() => change({}, true), [change]);

  return { row, loading, status, change, persist };
}
