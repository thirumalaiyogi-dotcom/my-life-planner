"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useConfirm } from "@/components/Confirm";
import { t } from "@/lib/t";

/** Asks first, then logs out and removes this account's offline copy from the device. */
export function useSignOut() {
  const router = useRouter();
  const confirm = useConfirm();
  return async () => {
    if (!(await confirm({ title: t("Log out?"), text: t("You can log back in any time. Your data stays safe."), confirm: t("Log out") }))) return;
    await createClient().auth.signOut();
    navigator.serviceWorker?.controller?.postMessage("clear-data");
    router.replace("/login");
    router.refresh();
  };
}
