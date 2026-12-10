"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Sheet from "./Sheet";
import { t } from "@/lib/t";
import { haptic } from "@/lib/haptic";

/** Every ✓ (a finished habit or task) is one drop of water. The plant grows through these stages and never wilts. */
export const STAGES: { at: number; emoji: string; name: string }[] = [
  { at: 0, emoji: "🌰", name: "Seed" },
  { at: 5, emoji: "🌱", name: "Sprout" },
  { at: 20, emoji: "🌿", name: "Little plant" },
  { at: 50, emoji: "🪴", name: "Pot plant" },
  { at: 100, emoji: "🌳", name: "Young tree" },
  { at: 200, emoji: "🌸", name: "Flowering tree" },
  { at: 365, emoji: "🍎", name: "Fruit tree" },
  { at: 600, emoji: "🌈", name: "Rainbow garden" },
];

export function stageFor(drops: number) {
  let i = 0;
  while (i + 1 < STAGES.length && drops >= STAGES[i + 1].at) i++;
  return i;
}

async function countDrops() {
  const s = createClient();
  const [h, l, tk] = await Promise.all([
    s.from("habits").select("id,target"),
    s.from("habit_logs").select("habit_id,value").gt("value", 0).limit(20000),
    s.from("tasks").select("id", { count: "exact", head: true }).eq("done", true),
  ]);
  const target = new Map((h.data ?? []).map((x) => [x.id as string, Number(x.target) || 1]));
  const habitDrops = (l.data ?? []).filter((x) => Number(x.value) >= (target.get(x.habit_id) ?? 1)).length;
  return habitDrops + (tk.count ?? 0);
}

/** Home card: the plant, its stage, and how many ✓ until it grows again. `todayDone` = ✓ so far today. */
export default function GrowPlant({ todayDone }: { todayDone: number }) {
  const [drops, setDrops] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const [grew, setGrew] = useState(false);
  const prevStage = useRef<number | null>(null);

  useEffect(() => {
    let live = true;
    countDrops().then((n) => { if (live) setDrops(n); }).catch(() => { if (live) setDrops(0); });
    return () => { live = false; };
  }, [todayDone]);

  const stage = drops == null ? 0 : stageFor(drops);
  useEffect(() => {
    if (drops == null) return;
    if (prevStage.current != null && stage > prevStage.current) {
      haptic("success");
      setGrew(true);
      const id = setTimeout(() => setGrew(false), 2600);
      prevStage.current = stage;
      return () => clearTimeout(id);
    }
    prevStage.current = stage;
  }, [stage, drops]);

  if (drops == null) return <div className="skel h-28 rounded-3xl" aria-hidden="true" />;
  const cur = STAGES[stage], next = STAGES[stage + 1];
  const pct = next ? Math.round(((drops - cur.at) / (next.at - cur.at)) * 100) : 100;
  const watered = todayDone > 0;

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={t("My plant: {x}", { x: t(cur.name) })}
        className="tap w-full text-left bg-surface shadow-card rounded-3xl p-4 flex items-center gap-4 hover:bg-segment">
        <span className="relative size-20 shrink-0 rounded-full grid place-items-center text-5xl"
          style={{ background: watered ? "var(--good-soft)" : "var(--warn-soft)" }}>
          <span key={stage} className={grew ? "pop" : ""} aria-hidden="true">{cur.emoji}</span>
          {watered && <span className="absolute -top-1 -right-1 text-xl drop" aria-hidden="true">💧</span>}
        </span>
        <span className="flex-1 min-w-0 flex flex-col gap-1">
          <span className="text-xs font-bold uppercase tracking-wider text-good">{t("My plant")} · {t("Stage {n}", { n: stage + 1 })}</span>
          <span className="text-lg font-extrabold leading-snug">{grew ? t("It grew! 🎉") : t(cur.name)}</span>
          {next ? (
            <>
              <span className="h-2 rounded-full bg-segment overflow-hidden" aria-hidden="true">
                <span className="block h-full rounded-full bg-good transition-[width] duration-700" style={{ width: `${pct}%` }} />
              </span>
              <span className="text-sm text-muted">{t("{n} more ✓ to grow into {x}", { n: next.at - drops, x: `${next.emoji} ${t(next.name)}` })}</span>
            </>
          ) : <span className="text-sm text-muted">{t("Your garden is complete. Amazing!")}</span>}
          <span className="text-xs text-muted">{watered ? t("Watered today 💧") : t("Tick one thing today to water it.")}</span>
        </span>
      </button>

      <Sheet open={open} title={t("My plant")} onClose={() => setOpen(false)}>
        <p className="text-[15px] leading-relaxed">{t("Every ✓ you put on a habit or task is one drop of water. {n} drops so far!", { n: drops })}</p>
        <p className="text-sm text-muted">{t("Missed a day? No problem. Your plant never dies, it just waits for you.")}</p>
        <ul className="grid grid-cols-4 gap-2">
          {STAGES.map((s, i) => (
            <li key={s.name} className={`rounded-2xl p-2 flex flex-col items-center gap-1 text-center ${i === stage ? "bg-good-soft ring-2 ring-good" : i < stage ? "bg-segment" : "bg-segment opacity-50"}`}>
              <span className="text-3xl" aria-hidden="true">{i <= stage ? s.emoji : "❔"}</span>
              <span className="text-[11px] font-semibold leading-tight">{i <= stage ? t(s.name) : `${s.at} ✓`}</span>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => setOpen(false)} className="tap h-12 rounded-2xl bg-brand text-white font-bold">{t("Got it")}</button>
      </Sheet>
    </>
  );
}
