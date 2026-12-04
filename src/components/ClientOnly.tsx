"use client";

import { useSyncExternalStore } from "react";
import { t } from "@/lib/t";

const subscribe = () => () => {};

/** Placeholder blocks shaped like a screen, shown while it loads. */
export function Skeleton() {
  return (
    <div className="animate-pulse flex flex-col gap-3.5" aria-busy="true" aria-label={t("Loading…")}>
      <div className="h-4 w-32 rounded bg-line" />
      <div className="h-7 w-56 rounded-lg bg-line" />
      <div className="h-32 rounded-3xl bg-brand-soft" />
      <div className="grid grid-cols-3 gap-2.5"><div className="h-20 rounded-3xl bg-surface" /><div className="h-20 rounded-3xl bg-surface" /><div className="h-20 rounded-3xl bg-surface" /></div>
      <div className="h-44 rounded-3xl bg-surface" />
    </div>
  );
}

/**
 * The app screens depend on the user's own clock ("today") and their signed-in data,
 * so they render in the browser only; the server sends a light loading shell.
 */
export default function ClientOnly({ children }: { children: React.ReactNode }) {
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  if (!mounted) return <Skeleton />;
  return <>{children}</>;
}
