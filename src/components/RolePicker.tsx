"use client";

import { ROLES, setRole, useRole } from "@/lib/role";
import { t } from "@/lib/t";
import { haptic } from "@/lib/haptic";

/** Four chips: Student / Working / Business / Other. */
export function RoleChips({ compact = false }: { compact?: boolean }) {
  const role = useRole();
  return (
    <div className={`grid ${compact ? "grid-cols-4" : "grid-cols-2 min-[420px]:grid-cols-4"} gap-2`} role="radiogroup" aria-label={t("I am a…")}>
      {ROLES.map(([r, e, l]) => (
        <button key={r} type="button" role="radio" aria-checked={role === r} onClick={() => { haptic("select"); setRole(r); }}
          className={`tap min-h-12 px-1 rounded-2xl font-semibold text-sm flex ${compact ? "flex-col" : ""} items-center justify-center gap-1 leading-tight
            ${role === r ? "bg-mustard text-[#111] font-bold ring-2 ring-[#111]" : "bg-field text-ink ring-2 ring-[color:var(--outline)]"}`}>
          <span aria-hidden="true">{e}</span><span className="min-w-0">{t(l)}</span>
        </button>
      ))}
    </div>
  );
}

/** Shown once on Home to people who joined before we asked. */
export default function RolePrompt() {
  const role = useRole();
  if (role) return null;
  return (
    <section className="fade-up bg-surface shadow-card rounded-3xl p-4 flex flex-col gap-3 mt-3">
      <div>
        <h2 className="font-bold">{t("Quick question: I am a…")}</h2>
        <p className="text-sm text-muted">{t("We'll show examples and habit ideas that fit you.")}</p>
      </div>
      <RoleChips />
    </section>
  );
}
