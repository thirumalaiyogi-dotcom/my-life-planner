"use client";

import { useState } from "react";
import type { Metric } from "@/lib/trackers";
import Sheet, { field, labelCls } from "@/components/Sheet";
import { t } from "@/lib/t";

export function fmt(v: number, m: Metric) {
  if (m.key === "steps") return v >= 1000 ? `${(v / 1000).toFixed(v % 1000 ? 1 : 0)}k` : String(v);
  return String(Math.round(v * 10) / 10);
}

/** Bright tile colour per metric (text on it is always near-black, in light and dark). */
const TILE: Record<string, string> = {
  water: "#8fd3ff", steps: "#ffa77a", sleep: "#9be27a", workout: "#ff9d8f", meditation: "#c9b8ff",
  meals: "#b9ee8f", reading: "#9be27a", learning: "#c9b8ff", skill: "#ffd166",
};

/** One metric as a bright tappable tile: label, "6 / 8" and a small outlined ring. */
export function RingTile({ m, value, goal, onOpen }: { m: Metric; value: number; goal: number; onOpen: () => void }) {
  const done = value >= goal;
  const c = 2 * Math.PI * 15, p = Math.min(1, value / goal);
  return (
    <button onClick={onOpen} className="tap rounded-3xl shadow-card p-3 flex text-left min-w-0 text-[#111]" style={{ background: TILE[m.key] ?? "#ffd166" }}
      aria-label={`${t(m.label)}: ${fmt(value, m)} / ${fmt(goal, m)} ${t(m.unit)}`}>
      <span className="fitbox flex-1 min-w-0 flex flex-col gap-1">
        <span className="flex items-start gap-1.5 text-[min(0.875rem,11cqi)] font-bold leading-tight min-w-0"><span aria-hidden="true">{m.emoji}</span><span className="min-w-0">{t(m.label)}</span></span>
        <span className="flex items-end justify-between gap-1">
          <span className="min-w-0">
            <span className="block font-number text-[1.3rem] leading-tight tabular-nums whitespace-nowrap">{fmt(value, m)}<span className="text-sm"> / {fmt(goal, m)}</span></span>
            <span className="block text-[11px] font-semibold opacity-75 truncate">{t(m.unit)}</span>
          </span>
          <svg viewBox="0 0 40 40" className="size-10 shrink-0 -rotate-90" aria-hidden="true">
            <circle cx="20" cy="20" r="15" fill="#fff8e7" stroke="#111" strokeWidth="9" />
            <circle cx="20" cy="20" r="15" fill="none" stroke="#fff8e7" strokeWidth="5" />
            {p > 0 && <circle cx="20" cy="20" r="15" fill="none" stroke={done ? "#2f9e44" : m.color} strokeWidth="5" strokeLinecap="round" strokeDasharray={`${p * c} ${c}`} style={{ transition: "stroke-dasharray 600ms cubic-bezier(.2,.8,.2,1)" }} />}
            {done && <path d="M13 20.5l4.5 4.5 9-10" transform="rotate(90 20 20)" fill="none" stroke="#2f9e44" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />}
          </svg>
        </span>
      </span>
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
        <p className="font-number text-5xl tabular-nums">{fmt(value, m)}<span className="text-lg text-muted font-sans font-bold"> / {fmt(goal, m)} {t(m.unit)}</span></p>
      </div>
      <div className="h-4 rounded-full bg-segment ring-[2.5px] ring-[color:var(--outline)] overflow-hidden"><div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${pct}%`, background: value >= goal ? "var(--good)" : m.color }} /></div>

      {m.key === "water" && (
        <div className="grid grid-cols-4 gap-2" role="group" aria-label={t("Water")}>
          {Array.from({ length: Math.min(12, Math.max(goal, Math.ceil(value))) }, (_, i) => (
            <button key={i} onClick={() => set(value >= i + 1 ? i : i + 1)} aria-label={`${i + 1} ${t(m.unit)}`} aria-pressed={value >= i + 1}
              className={`tap h-14 rounded-2xl text-2xl ring-[2.5px] ring-[color:var(--outline)] ${value >= i + 1 ? "bg-[#8fd3ff] shadow-[3px_3px_0_var(--hard)]" : "bg-field opacity-60"}`}>💧</button>
          ))}
        </div>
      )}
      {m.choices ? (
        <div className="grid grid-cols-4 gap-2">
          {m.choices.map((c) => (
            <button key={c} onClick={() => set(c)} className={`tap h-12 rounded-2xl font-number ${value === c ? "bg-mustard text-[#111] ring-[2.5px] ring-[color:var(--outline)] shadow-[3px_3px_0_var(--hard)]" : "bg-field ring-2 ring-[color:var(--outline)]/60"}`}>{c}h</button>
          ))}
        </div>
      ) : (
        <div className="flex gap-2">
          <button onClick={() => set(value - m.step)} disabled={value <= 0} aria-label={t("Decrease {x}", { x: t(m.label) })}
            className="tap h-14 w-14 shrink-0 rounded-full bg-field ring-[2.5px] ring-[color:var(--outline)] text-2xl font-bold disabled:opacity-40">−</button>
          {m.quick.map((q) => (
            <button key={q} onClick={() => set(value + q)} className="tap h-14 flex-1 rounded-full bg-mustard text-[#111] ring-[2.5px] ring-[color:var(--outline)] shadow-[4px_4px_0_var(--hard)] font-number text-lg">+{fmt(q, m)}</button>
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
      <button onClick={() => { if (noteDraft !== note) onNote(noteDraft); onClose(); }} className="tap h-14 rounded-full bg-brand font-display text-lg font-bold">{t("Done")}</button>
    </Sheet>
  );
}
