"use client";

import { useState } from "react";
import type { Metric } from "@/lib/trackers";
import Sheet, { field, labelCls } from "@/components/Sheet";
import { t } from "@/lib/t";

export function fmt(v: number, m: Metric) {
  if (m.key === "steps") return v >= 1000 ? `${(v / 1000).toFixed(v % 1000 ? 1 : 0)}k` : String(v);
  return String(Math.round(v * 10) / 10);
}

function Ring({ pct, color, children }: { pct: number; color: string; children: React.ReactNode }) {
  const c = 2 * Math.PI * 34;
  const p = Math.min(1, pct);
  return (
    <div className="relative size-[84px] shrink-0">
      <svg viewBox="0 0 80 80" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="40" cy="40" r="34" fill="none" stroke="color-mix(in srgb, var(--ink) 8%, transparent)" strokeWidth="8" />
        <circle cx="40" cy="40" r="34" fill="none" stroke={pct >= 1 ? "var(--good)" : color} strokeWidth="8" strokeLinecap="round"
          strokeDasharray={`${p * c} ${c}`} style={{ transition: "stroke-dasharray 600ms cubic-bezier(.2,.8,.2,1)" }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center leading-none">{children}</div>
    </div>
  );
}

/** One metric as a tappable ring tile. */
export function RingTile({ m, value, goal, onOpen }: { m: Metric; value: number; goal: number; onOpen: () => void }) {
  const done = value >= goal;
  return (
    <button onClick={onOpen} className="tap rounded-3xl bg-surface shadow-card p-3 flex flex-col items-center gap-1.5 text-center min-w-0"
      aria-label={`${t(m.label)}: ${fmt(value, m)} / ${fmt(goal, m)} ${t(m.unit)}`}>
      <Ring pct={value / goal} color={m.color}>
        <span>
          <span className="block text-xl" aria-hidden="true">{done ? "✅" : m.emoji}</span>
          <span className="block text-sm font-extrabold tabular-nums mt-0.5">{fmt(value, m)}</span>
        </span>
      </Ring>
      <span className="text-sm font-bold leading-tight break-words">{t(m.label)}</span>
      <span className="text-[11px] text-muted">{t("goal")} {fmt(goal, m)} {t(m.unit)}</span>
    </button>
  );
}

/** Quick logging for one metric: +buttons / choices, exact number, optional note, and the daily goal. */
export function LogSheet({ m, value, note, goal, onClose, onSet, onNote, onGoal }: {
  m: Metric; value: number; note: string; goal: number; onClose: () => void;
  onSet: (v: number) => void; onNote: (v: string) => void; onGoal: (v: number) => void;
}) {
  const [exact, setExact] = useState(String(value));
  const [noteDraft, setNoteDraft] = useState(note);
  const [goalDraft, setGoalDraft] = useState(String(goal));
  const clamp = (v: number) => Math.max(0, Math.min(m.max, Math.round(v * 10) / 10));
  const set = (v: number) => { const n = clamp(v); setExact(String(n)); onSet(n); try { navigator.vibrate?.(8); } catch {} };
  const pct = Math.min(100, (value / goal) * 100);

  return (
    <Sheet open title={`${m.emoji} ${t(m.label)}`} onClose={() => { if (noteDraft !== note) onNote(noteDraft); onClose(); }}>
      <div className="flex items-end justify-between gap-3">
        <p className="text-5xl font-extrabold tabular-nums">{fmt(value, m)}<span className="text-lg text-muted font-bold"> / {fmt(goal, m)} {t(m.unit)}</span></p>
      </div>
      <div className="h-2.5 rounded-full bg-segment overflow-hidden"><div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${pct}%`, background: value >= goal ? "var(--good)" : m.color }} /></div>

      {m.choices ? (
        <div className="grid grid-cols-4 gap-2">
          {m.choices.map((c) => (
            <button key={c} onClick={() => set(c)} className={`tap h-12 rounded-2xl font-extrabold ${value === c ? "bg-brand text-white" : "bg-segment"}`}>{c}h</button>
          ))}
        </div>
      ) : (
        <div className="flex gap-2">
          <button onClick={() => set(value - m.step)} disabled={value <= 0} aria-label={t("Decrease {x}", { x: t(m.label) })}
            className="tap h-14 w-14 shrink-0 rounded-2xl bg-segment text-2xl font-bold disabled:opacity-40">−</button>
          {m.quick.map((q) => (
            <button key={q} onClick={() => set(value + q)} className="tap h-14 flex-1 rounded-2xl text-white text-lg font-extrabold" style={{ background: m.color }}>+{fmt(q, m)}</button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <label className={labelCls}>{t("Exact amount")}
          <input type="number" inputMode="decimal" min={0} max={m.max} step={m.step} value={exact}
            onChange={(e) => setExact(e.target.value)} onBlur={() => set(Number(exact) || 0)} className={field} />
        </label>
        <label className={labelCls}>{t("Daily goal")}
          <input type="number" inputMode="decimal" min={m.step} max={m.max} step={m.step} value={goalDraft}
            onChange={(e) => setGoalDraft(e.target.value)} onBlur={() => { const g = clamp(Number(goalDraft)); if (g > 0 && g !== goal) onGoal(g); else setGoalDraft(String(goal)); }} className={field} />
        </label>
      </div>
      {m.note && (
        <label className={labelCls}>{t(m.note.label)} <span className="text-muted font-normal">({t("optional")})</span>
          <input value={noteDraft} maxLength={200} onChange={(e) => setNoteDraft(e.target.value)} onBlur={() => noteDraft !== note && onNote(noteDraft)}
            placeholder={t(m.note.placeholder)} className={field} />
        </label>
      )}
      <button onClick={() => { if (noteDraft !== note) onNote(noteDraft); onClose(); }} className="tap h-12 rounded-2xl bg-ink text-canvas font-bold">{t("Done")}</button>
    </Sheet>
  );
}
