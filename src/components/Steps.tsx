"use client";

import { useState } from "react";
import type { Step } from "@/lib/types";
import Icon from "./Icon";
import { haptic } from "@/lib/haptic";
import { t } from "@/lib/t";

/** Small steps inside a task (subtasks): tick, remove, or add one with Enter. */
export default function Steps({ steps, onChange }: { steps: Step[]; onChange: (s: Step[]) => void }) {
  const [draft, setDraft] = useState("");
  const done = steps.filter((s) => s.d).length;
  function add() {
    const v = draft.trim();
    if (!v || steps.length >= 30) return;
    onChange([...steps, { t: v.slice(0, 120), d: false }]);
    setDraft("");
  }
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between text-sm font-semibold">
        <span id="steps-label">{t("Steps")}</span>
        {steps.length > 0 && <span className="text-xs text-muted tabular-nums">{t("{a} of {b} done", { a: done, b: steps.length })}</span>}
      </div>
      {steps.length > 0 && (
        <ul aria-labelledby="steps-label" className="flex flex-col rounded-xl border border-line px-2">
          {steps.map((s, i) => (
            <li key={i} className="flex items-center gap-1 min-h-12 border-b border-line last:border-b-0">
              <button type="button" role="checkbox" aria-checked={s.d} aria-label={t("Done: {x}", { x: s.t })}
                onClick={() => { haptic(s.d ? "tap" : "success"); onChange(steps.map((x, j) => (j === i ? { ...x, d: !x.d } : x))); }}
                className="tap size-11 -ml-1.5 shrink-0 grid place-items-center rounded-full">
                <span className={`size-5 rounded-full grid place-items-center border-[1.5px] ${s.d ? "bg-brand border-brand text-white" : "border-check"}`}>
                  {s.d && <Icon name="tick" size={11} stroke={3.4} />}
                </span>
              </button>
              <span className={`flex-1 min-w-0 text-[15px] break-words ${s.d ? "text-faint" : ""}`}>{s.t}</span>
              <button type="button" onClick={() => onChange(steps.filter((_, j) => j !== i))} aria-label={t("Remove {x}", { x: s.t })}
                className="tap size-11 shrink-0 grid place-items-center rounded-full text-faint hover:text-bad">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <label className="sr-only" htmlFor="new-step">{t("Add a step")}</label>
        <input id="new-step" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={120}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
          placeholder={t("+ Add a step")} enterKeyHint="done"
          className="h-12 flex-1 min-w-0 rounded-xl border border-dashed border-line bg-surface px-3 outline-none focus:border-brand focus:border-solid" />
        {draft.trim() && <button type="button" onClick={add} className="tap h-12 px-4 rounded-xl bg-brand-soft text-brand font-bold shrink-0">{t("Add")}</button>}
      </div>
    </div>
  );
}
