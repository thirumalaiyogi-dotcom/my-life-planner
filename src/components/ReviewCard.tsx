"use client";

import { useState } from "react";
import Link from "next/link";
import { reviewDue } from "@/lib/review";
import { t } from "@/lib/t";

/** Weekend nudge on Home: "Your weekly review is ready". */
export default function ReviewCard() {
  const [show] = useState(() => reviewDue());
  if (!show) return null;
  return (
    <Link href="/review" className="tap fade-up mt-3 bg-ink text-canvas rounded-3xl p-4 flex items-center gap-4">
      <span className="size-12 shrink-0 rounded-2xl bg-white/15 grid place-items-center text-2xl" aria-hidden="true">🗓️</span>
      <span className="flex-1 min-w-0">
        <span className="block font-bold">{t("Your weekly review is ready")}</span>
        <span className="block text-sm opacity-75">{t("2 minutes: see your week and plan the next one.")}</span>
      </span>
      <span aria-hidden="true" className="text-xl">›</span>
    </Link>
  );
}
