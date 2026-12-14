"use client";

import { useMoney } from "@/hooks/useMoney";
import { inr2, methodLabel, type Tx } from "@/lib/money";
import { t } from "@/lib/t";

/** One money entry in a list: icon, what it was, where from, amount (− spent, + received, ⇄ moved). */
export default function TxRow({ tx, onOpen }: { tx: Tx; onOpen: () => void }) {
  const m = useMoney();
  const kind = tx.type === "income" ? "income" : "expense";
  const from = m.account(tx.account_id), to = m.account(tx.to_account);
  const title = tx.type === "transfer" ? `${from?.name ?? "?"} → ${to?.name ?? "?"}` : tx.note || m.catLabel(kind, tx.category, tx.subcategory);
  const meta = tx.type === "transfer" ? [t("Transfer"), tx.note]
    : [tx.note ? m.catLabel(kind, tx.category, tx.subcategory) : null, from?.name, tx.method ? t(methodLabel(tx.method) ?? "") : null];
  return (
    <li>
      <button onClick={onOpen} className="tap w-full flex items-center gap-3 py-2.5 min-h-16 text-left border-b border-line">
        <span className="size-11 rounded-2xl grid place-items-center text-xl shrink-0" aria-hidden="true"
          style={{ background: tx.type === "transfer" ? "var(--segment)" : `color-mix(in srgb, ${m.catColor(kind, tx.category)} 14%, transparent)` }}>
          {tx.type === "transfer" ? "⇄" : m.catEmoji(kind, tx.category)}
        </span>
        <span className="flex-1 min-w-0">
          <span className="block font-semibold truncate">{title}</span>
          <span className="block text-xs text-muted truncate">
            {[...meta, tx.time].filter(Boolean).join(" · ")}{tx.receipt ? " · 📎" : ""}{tx.schedule_id ? " · ↻" : ""}
          </span>
        </span>
        <span className={`font-bold tabular-nums shrink-0 ${tx.type === "income" ? "text-good-ink" : tx.type === "transfer" ? "text-muted" : ""}`}>
          {tx.type === "income" ? "+" : tx.type === "expense" ? "−" : ""}{inr2(tx.amount)}
        </span>
      </button>
    </li>
  );
}
