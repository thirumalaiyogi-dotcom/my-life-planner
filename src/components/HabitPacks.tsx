"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Sheet from "./Sheet";
import type { TimeOfDay } from "@/lib/types";
import { t } from "@/lib/t";

type H = { name: string; target: number; unit: string | null; time_of_day: TimeOfDay; cue: string | null };
const h = (name: string, time_of_day: TimeOfDay, target = 1, unit: string | null = null, cue: string | null = null): H => ({ name, target, unit, time_of_day, cue });

/** Ready-made habit sets. Each habit starts tiny (2-minute rule) so it is easy to begin. */
const PACKS: { emoji: string; title: string; text: string; habits: H[] }[] = [
  { emoji: "🎒", title: "Student", text: "Homework, study time and good sleep.", habits: [
    h("Finish today's homework", "evening", 1, null, "I come home from school"), h("Study for 1 hour", "evening"),
    h("Revise today's lessons", "evening", 1, null, "dinner"), h("Pack my school bag", "evening"), h("Sleep by 10 pm", "evening"),
  ] },
  { emoji: "🌅", title: "Morning routine", text: "Start the day calm and fresh.", habits: [
    h("Wake up by 6 am", "morning"), h("Drink a glass of water", "morning", 1, null, "I wake up"),
    h("Stretch for 5 minutes", "morning", 1, null, "I drink water"), h("Write 3 things I'm grateful for", "morning"),
  ] },
  { emoji: "💪", title: "Health", text: "Small daily steps for a fit body.", habits: [
    h("Drink 8 glasses of water", "any", 8, "glasses"), h("Walk 20 minutes", "evening"),
    h("Eat one fruit", "afternoon"), h("Sleep by 10:30 pm", "evening"),
  ] },
  { emoji: "📚", title: "Study & growth", text: "Learn a little every day.", habits: [
    h("Read 10 pages", "evening", 10, "pages"), h("Learn something new for 20 minutes", "any"),
    h("Revise today's notes", "evening", 1, null, "dinner"),
  ] },
  { emoji: "🧘", title: "Calm mind", text: "Less stress, better focus.", habits: [
    h("Meditate 5 minutes", "morning"), h("No phone for the first 30 minutes", "morning"),
    h("Write a short journal", "evening", 1, null, "I get into bed"),
  ] },
];

export default function HabitPacks({ onClose, onAdded }: { onClose: () => void; onAdded: () => void }) {
  const [pick, setPick] = useState<number | null>(null);
  const [chosen, setChosen] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);

  function open(i: number) {
    setPick(i);
    setChosen(new Set(PACKS[i].habits.map((_, k) => k)));
  }

  async function add() {
    if (pick === null) return;
    setBusy(true);
    const rows = PACKS[pick].habits.filter((_, k) => chosen.has(k)).map((x, k) => ({ ...x, name: t(x.name), cue: x.cue ? t(x.cue) : null, color: ["violet", "green", "blue", "pink", "amber", "teal"][(pick + k) % 6] }));
    if (rows.length) await createClient().from("habits").insert(rows);
    setBusy(false);
    onAdded();
    onClose();
  }

  return (
    <Sheet open title={pick === null ? t("Ready habit packs") : `${PACKS[pick].emoji} ${t(PACKS[pick].title)}`} onClose={onClose}>
      {pick === null ? (
        <div className="grid grid-cols-2 gap-2.5">
          {PACKS.map((p, i) => (
            <button key={p.title} onClick={() => open(i)} className="tap rounded-2xl bg-segment p-4 text-left flex flex-col gap-1 min-h-32">
              <span className="text-3xl" aria-hidden="true">{p.emoji}</span>
              <span className="font-bold leading-tight">{t(p.title)}</span>
              <span className="text-xs text-muted">{t(p.text)}</span>
            </button>
          ))}
        </div>
      ) : (
        <>
          <ul className="flex flex-col gap-2">
            {PACKS[pick].habits.map((x, k) => (
              <li key={k}>
                <button role="checkbox" aria-checked={chosen.has(k)} onClick={() => setChosen((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; })}
                  className={`tap w-full min-h-14 rounded-2xl px-4 py-2 flex items-center gap-3 text-left ${chosen.has(k) ? "bg-brand-soft" : "bg-segment"}`}>
                  <span className={`size-6 shrink-0 rounded-md grid place-items-center text-sm font-bold ${chosen.has(k) ? "bg-brand text-white" : "border-2 border-check"}`}>{chosen.has(k) ? "✓" : ""}</span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-semibold">{t(x.name)}</span>
                    {x.cue && <span className="block text-xs text-brand">↪ {t("after {x}", { x: t(x.cue) })}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted">{t("Start small. You can change any habit later.")}</p>
          <div className="grid grid-cols-[auto_1fr] gap-2">
            <button onClick={() => setPick(null)} className="tap h-12 px-4 rounded-2xl bg-segment font-bold">{t("Back")}</button>
            <button onClick={add} disabled={busy || chosen.size === 0} className="tap h-12 rounded-2xl bg-brand text-white font-bold disabled:opacity-50">
              {t("Add {n} habits", { n: chosen.size })}
            </button>
          </div>
        </>
      )}
    </Sheet>
  );
}
