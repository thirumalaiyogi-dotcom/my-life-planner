"use client";

import { useSyncExternalStore } from "react";
import { t } from "@/lib/t";

const subscribe = () => () => {};

/**
 * The app screens depend on the user's own clock ("today") and their signed-in data,
 * so they render in the browser only; the server sends a light loading shell.
 */
export default function ClientOnly({ children }: { children: React.ReactNode }) {
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  if (!mounted) return <p className="text-muted py-10 text-center">{t("Loading…")}</p>;
  return <>{children}</>;
}
