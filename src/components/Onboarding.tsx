"use client";

import { FREE_LIMIT } from "@/lib/pro";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { t } from "@/lib/t";
import { LangSwitch } from "@/lib/i18n";
import Icon from "./Icon";
import { Art } from "./art/Art";
import { ROLES, STARTER_PICKS, setRole, useRole, type Role } from "@/lib/role";

const STARTERS = [
  { name: "Drink 8 glasses of water", target: 8, unit: "glasses" },
  { name: "Study for 1 hour", target: 1, unit: null },
  { name: "Plan tomorrow's top 3", target: 1, unit: null },
  { name: "Review the day's accounts", target: 1, unit: null },
  { name: "Sleep before 11 pm", target: 1, unit: null },
  { name: "Walk 30 minutes", target: 1, unit: null },
  { name: "Read 10 pages", target: 1, unit: null },
  { name: "Meditate 10 minutes", target: 1, unit: null },
  { name: "Exercise", target: 1, unit: null },
  { name: "Write 3 things I'm grateful for", target: 1, unit: null },
  { name: "No sugar after 7 pm", target: 1, unit: null },
];

const GOAL_IDEAS: Record<Role, string[]> = {
  student: ["Score above 90% in exams", "Get an internship", "Read 24 books in 2027", "Learn a new skill"],
  work: ["Get a promotion", "Save ₹1,00,000", "Read 24 books in 2027", "Run a 10K"],
  business: ["Double monthly sales", "Save ₹5,00,000", "Hire 2 people", "Learn digital marketing"],
  other: ["Read 24 books in 2027", "Save ₹1,00,000", "Lose 5 kg", "Learn a new skill"],
};

export default function Onboarding({ name, onDone }: { name: string; onDone: () => void }) {
  const [step, setStep] = useState(0);
  const role = useRole();
  const [picked, setPicked] = useState<string[]>(STARTER_PICKS[role ?? "other"]);
  function chooseRole(r: Role) { setRole(r); setPicked(STARTER_PICKS[r]); }
  const [goal, setGoal] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggle(n: string) {
    setPicked((p) => (p.includes(n) ? p.filter((x) => x !== n) : [...p, n]));
  }

  async function finish() {
    setBusy(true);
    setError(null);
    const s = createClient();
    const habits = STARTERS.filter((h) => picked.includes(h.name)).slice(0, FREE_LIMIT.habits).map((h) => ({ ...h, name: t(h.name), unit: h.unit && t(h.unit) }));
    const jobs = [];
    if (habits.length) jobs.push(s.from("habits").insert(habits));
    if (goal.trim()) jobs.push(s.from("goals").insert({ title: goal.trim(), period: "year" }));
    const results = await Promise.all(jobs);
    const failed = results.find((r) => r.error);
    setBusy(false);
    if (failed?.error) return setError(failed.error.message);
    onDone();
  }

  const dots = (
    <div className="flex gap-1.5" aria-label={t("Step {n} of 3", { n: step + 1 })}>
      {[0, 1, 2].map((i) => <span key={i} className={`size-3.5 rounded-full ring-2 ring-[color:var(--outline)] transition-colors ${i <= step ? "bg-mustard" : "bg-field"}`} />)}
    </div>
  );

  return (
    <section className="fade-up bg-surface rounded-3xl p-5 flex flex-col gap-4 shadow-float">
      <div className="flex items-center justify-between">
        {dots}
        <button onClick={onDone} className="text-sm font-bold underline underline-offset-4 decoration-2 min-h-12 px-2">{t("Skip")}</button>
      </div>

      {step === 0 && (
        <>
          <div className="flex items-end justify-between gap-2 -mt-2">
            <h2 className="font-display font-extrabold text-[clamp(1.2rem,5.5vw,1.5rem)] leading-tight">{name ? t("Welcome, {name}!", { name }) : t("Welcome!")}</h2>
            <Art name="arun-thumbs" width={92} className="shrink-0 -mb-1" priority />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-y-2 border-dashed border-line py-3">
            <span className="font-bold">{t("Language")}</span>
            <LangSwitch />
          </div>
          <div className="flex flex-col gap-2">
            <h2 className="font-display font-extrabold text-lg">{t("I am a…")}</h2>
            <div className="grid grid-cols-2 min-[420px]:grid-cols-4 gap-2" role="radiogroup" aria-label={t("I am a…")}>
              {ROLES.map(([r, e, l]) => (
                <button key={r} type="button" role="radio" aria-checked={role === r} onClick={() => chooseRole(r)}
                  className={`tap min-h-14 rounded-2xl ring-2 font-semibold text-sm flex items-center justify-center gap-2 ${role === r ? "ring-[#111] bg-mustard text-[#111] font-bold shadow-card" : "ring-[color:var(--outline)] bg-field"}`}>
                  <span aria-hidden="true">{e}</span>{t(l)}
                </button>
              ))}
            </div>
          </div>
          <div>
            <h2 className="font-display font-extrabold text-lg">{t("Pick your first habits")}</h2>
            <p className="text-sm text-muted mt-1">{t("Start small. You can add, change or remove habits any time.")}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {STARTERS.map((h) => {
              const on = picked.includes(h.name);
              return (
                <button key={h.name} onClick={() => toggle(h.name)} aria-pressed={on}
                  className={`tap min-h-12 px-3.5 rounded-full text-sm font-semibold ring-2 transition-colors ${on ? "bg-[#9be27a] ring-[#111] text-[#111] font-bold" : "ring-[color:var(--outline)] bg-field text-ink"}`}>
                  {on ? "✓ " : ""}{t(h.name)}
                </button>
              );
            })}
          </div>
          <button onClick={() => setStep(1)} className="tap h-14 rounded-full bg-brand font-display font-extrabold text-lg">
            {picked.length === 0 ? t("Continue") : picked.length === 1 ? t("Continue with 1 habit") : t("Continue with {n} habits", { n: picked.length })}
          </button>
        </>
      )}

      {step === 1 && (
        <>
          <div className="flex items-center gap-3">
            <Art name="arun-stairs" width={84} className="shrink-0" />
            <div>
            <h2 className="font-display font-extrabold text-[clamp(1.15rem,5vw,1.4rem)] leading-tight">{t("What is one big goal for this year?")}</h2>
            <p className="text-sm text-muted mt-1">{t("You will see it in the Progress tab.")}</p>
            </div>
          </div>
          <input value={goal} onChange={(e) => setGoal(e.target.value)} maxLength={200} placeholder={t("Type your goal…")} aria-label={t("Yearly goal")}
            className="h-12 rounded-xl px-4" />
          <div className="flex flex-wrap gap-2">
            {GOAL_IDEAS[role ?? "other"].map((g) => (
              <button key={g} onClick={() => setGoal(t(g))} className={`tap min-h-12 px-3.5 rounded-full text-sm font-semibold ring-2 ${goal === t(g) ? "bg-mustard ring-[#111] text-[#111] font-bold" : "bg-field ring-[color:var(--outline)]"}`}>{t(g)}</button>
            ))}
          </div>
          <div className="flex gap-2">
            <button onClick={() => setStep(0)} className="tap h-14 px-5 rounded-full bg-field ring-2 ring-[color:var(--outline)] font-bold">{t("Back")}</button>
            <button onClick={() => setStep(2)} className="tap flex-1 h-14 rounded-full bg-brand font-display font-extrabold text-lg">{t("Next")}</button>
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <div className="flex items-center gap-3">
            <Art name="priya-cheer" width={84} className="shrink-0" />
            <h2 className="font-display font-extrabold text-[clamp(1.2rem,5.5vw,1.5rem)] leading-tight">{t("3 things to know")}</h2>
          </div>
          <ol className="flex flex-col gap-3">
            {([["plus", "Tap “+ Add” to add a task or a habit."], ["check", "Tap the circle when you finish something."], ["reports", "See your goals, money and reports in Progress."]] as const).map(([icon, text], i) => (
              <li key={i} className="flex items-center gap-3 rounded-2xl ring-2 ring-[color:var(--outline)] bg-field p-3">
                <span className={`size-11 shrink-0 rounded-xl ring-2 ring-[#111] text-[#111] grid place-items-center ${["bg-mustard", "bg-[#9be27a]", "bg-[#a8dcff]"][i]}`}><Icon name={icon} size={20} stroke={2.4} /></span>
                <span className="font-semibold">{t(text)}</span>
              </li>
            ))}
          </ol>
          {error && <p role="alert" className="text-sm text-bad">{error}</p>}
          <div className="flex gap-2">
            <button onClick={() => setStep(1)} className="tap h-14 px-5 rounded-full bg-field ring-2 ring-[color:var(--outline)] font-bold">{t("Back")}</button>
            <button onClick={finish} disabled={busy} className="tap flex-1 h-14 rounded-full bg-brand font-display font-extrabold text-lg disabled:opacity-60">
              {busy ? t("Setting up…") : t("Start planning")}
            </button>
          </div>
        </>
      )}

    </section>
  );
}
