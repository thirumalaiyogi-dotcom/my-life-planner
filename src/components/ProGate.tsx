"use client";

import Link from "next/link";
import { usePro } from "@/lib/pro";
import { Art } from "@/components/art/Art";
import { t } from "@/lib/t";

/** Shows its children to Pro users; everyone else sees a friendly ₹99 unlock card. */
export default function ProGate({ children, what, from, compact }: { children: React.ReactNode; what: string; from: string; compact?: boolean }) {
  const pro = usePro();
  if (pro) return <>{children}</>;
  if (compact) return (
    <Link href={`/unlock?from=${from}`} className="tap bg-surface shadow-card rounded-3xl p-4 flex items-center gap-3">
      <span className="size-12 shrink-0 rounded-2xl bg-mustard text-[#111] ring-2 ring-[#111] grid place-items-center text-2xl">🏅</span>
      <span className="flex-1 min-w-0">
        <span className="block font-display font-extrabold">{what} · 🔒 Pro</span>
        <span className="block text-sm text-muted">{t("Unlock everything once for ₹99. No monthly fees.")}</span>
      </span>
      <span className="font-black text-xl">›</span>
    </Link>
  );
  return (
    <div className="bg-surface shadow-card rounded-3xl p-5 flex flex-col items-center text-center gap-3">
      <Art name="arun-peek" width={200} className="h-auto w-48" />
      <span className="px-3 py-1 rounded-full bg-mustard text-[#111] ring-2 ring-[#111] text-sm font-black">🔒 Pro</span>
      <h2 className="font-display font-extrabold text-xl leading-tight">{t("{x} is part of Pro", { x: what })}</h2>
      <p className="text-[15px] text-muted">{t("Unlock everything once for ₹99. No monthly fees.")}</p>
      <Link href={`/unlock?from=${from}`} className="tap h-14 w-full rounded-full bg-brand font-display font-extrabold text-lg grid place-items-center">{t("Unlock for ₹99")}</Link>
    </div>
  );
}
