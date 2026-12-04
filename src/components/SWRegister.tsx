"use client";

import { useEffect } from "react";

/** Registers the service worker (reminders now, offline support later). */
export default function SWRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
  }, []);
  return null;
}
