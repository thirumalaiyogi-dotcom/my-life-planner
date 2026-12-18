"use client";

import { useSyncExternalStore } from "react";
import { t } from "@/lib/t";

function subscribe(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => { window.removeEventListener("online", cb); window.removeEventListener("offline", cb); };
}

/** Tells the user when they are offline: they still see their last data, but changes cannot be saved. */
export default function OfflineBanner() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  if (online) return null;
  return (
    <div role="status" className="sticky top-0 z-30 bg-bad-soft text-ink border-b-[3px] border-[color:var(--outline)] text-[13px] font-bold text-center px-4 py-2">
      {t("You're offline. Showing your last saved data. Changes will not save until you reconnect.")}
    </div>
  );
}
