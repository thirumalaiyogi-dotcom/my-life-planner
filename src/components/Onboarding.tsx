"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { t } from "@/lib/t";

const STARTERS = [
  { name: "Drink 8 glasses of water", target: 8, unit: "glasses" },
  { name: "Walk 30 minutes", target: 1, unit: null },
  { name: "Read 10 pages", target: 1, unit: null },
  { name: "Meditate 10 minutes", target: 1, unit: null },
  { name: "Exercise", target: 1, unit: null },
  { name: "Sleep before 10:30 pm", target: 1, unit: null },
  { name: "Write 3 things I'm grateful for", target: 1, unit: null },
  { name: "No sugar after 7 pm", target: 1, unit: null },
];

const GOAL_IDEAS = ["Read 24 books in 2027", "Walk 2 million steps", "Save ₹1,00,000", "Learn a new skill"];

export default function Onboarding({ name, onDone }: { name: string; onDone: () => void }) {
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<string[]>([STARTERS[0].name, STARTERS[1].name, STARTERS[2].name]);
  const [goal, setGoal] = useState("");
  const [budget, setBudget] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggle(n: string) {
    setPicked((p) => (p.includes(n) ? p.filter((x) => x !== n) : [...p, n]));
  }

  async function finish() {
    setBusy(true);
    setError(null);
    const s = createClient();
    const habits = STARTERS.filter((h) => picked.includes(h.name)).map((h) => ({ ...h, name: t(h.name), unit: h.unit && t(h.unit) }));
    const jobs = [];
    if (habits.length) jobs.push(s.from("habits").insert(habits));
    if (goal.trim()) jobs.push(s.from("goals").insert({ title: goal.trim(), period: "year" }));
    const amt = Number(budget);
    if (amt > 0) {
      const d = new Date();
      const month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
      jobs.push(s.from("budgets").upsert({ month, amount: amt }, { onConflict: "user_id,month" }));
    }
    const results = await Promise.all(jobs);
    const failed = results.find((r) => r.error);
    setBusy(false);
    if (failed?.error) return setError(failed.error.message);
    onDone();
  }

  const dots = (
    <div className="flex gap-1.5" aria-label={t("Step {n} of 3", { n: step + 1 })}>
      {[0, 1, 2].map((i) => <span key={i} className={`h-1.5 rounded-full transition-all ${i === step ? "w-6 bg-brand" : "w-1.5 bg-[#c9c6f5]"}`} />)}
    </div>
  );

  return (
    <section className="fade-up bg-white rounded-3xl p-5 flex flex-col gap-4 shadow-[0_8px_24px_rgba(30,27,75,0.08)]">
      <div className="flex items-center justify-between">
        {dots}
        <button onClick={onDone} className="text-sm text-muted min-h-11 px-2">{t("Skip")}</button>
      </div>

      {step === 0 && (
        <>
          <div>
            <h2 className="text-xl font-extrabold">{name ? t("Welcome, {name}! Pick your first habits", { name }) : t("Welcome! Pick your first habits")}</h2>
            <p className="text-sm text-muted mt-1">{t("Start small. You can add, change or remove habits any time.")}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {STARTERS.map((h) => {
              const on = picked.includes(h.name);
              return (
                <button key={h.name} onClick={() => toggle(h.name)} aria-pressed={on}
                  className={`min-h-11 px-3.5 rounded-2xl text-sm font-semibold border-2 transition-colors ${on ? "bg-brand border-brand text-white" : "border-line text-ink"}`}>
                  {on ? "✓ " : ""}{t(h.name)}
                </button>
              );
            })}
          </div>
          <button onClick={() => setStep(1)} className="h-12 rounded-2xl bg-brand text-white font-bold">
            {picked.length === 0 ? t("Continue") : picked.length === 1 ? t("Continue with 1 habit") : t("Continue with {n} habits", { n: picked.length })}
          </button>
        </>
      )}

      {step === 1 && (
        <>
          <div>
            <h2 className="text-xl font-extrabold">{t("What is one big goal for this year?")}</h2>
            <p className="text-sm text-muted mt-1">{t("We'll track your progress on the Today screen.")}</p>
          </div>
          <input value={goal} onChange={(e) => setGoal(e.target.value)} maxLength={200} placeholder={t("Type your goal…")} aria-label={t("Yearly goal")}
            className="h-12 rounded-xl border border-line px-4" />
          <div className="flex flex-wrap gap-2">
            {GOAL_IDEAS.map((g) => (
              <button key={g} onClick={() => setGoal(t(g))} className="min-h-10 px-3 rounded-xl bg-brand-soft text-brand text-sm font-semibold">{t(g)}</button>
            ))}
          </div>
          <div className="flex gap-2">
            <button onClick={() => setStep(0)} className="h-12 px-5 rounded-2xl border border-line font-bold">{t("Back")}</button>
            <button onClick={() => setStep(2)} className="flex-1 h-12 rounded-2xl bg-brand text-white font-bold">{t("Continue")}</button>
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <div>
            <h2 className="text-xl font-extrabold">{t("Set a monthly spending budget")}</h2>
            <p className="text-sm text-muted mt-1">{t("Optional. It helps the Finance tracker show how much is left.")}</p>
          </div>
          <label className="flex items-center gap-2 h-12 rounded-xl border border-line px-4">
            <span className="font-bold text-muted">₹</span>
            <input type="number" inputMode="decimal" min="0" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder={t("e.g. 20000")}
              aria-label={t("Monthly budget in rupees")} className="flex-1 h-full outline-none" />
          </label>
          {error && <p role="alert" className="text-sm text-bad">{error}</p>}
          <div className="flex gap-2">
            <button onClick={() => setStep(1)} className="h-12 px-5 rounded-2xl border border-line font-bold">{t("Back")}</button>
            <button onClick={finish} disabled={busy} className="flex-1 h-12 rounded-2xl bg-brand text-white font-bold disabled:opacity-60">
              {busy ? t("Setting up…") : t("Start planning")}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
