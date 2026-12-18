"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { todayISO } from "@/lib/dates";
import { METRICS, type Metric } from "@/lib/trackers";
import { BADGES, GRADES, LEVELS, LEVEL_METAL, badgeStates, gradeOf, nextGrade, periodGrades, type Area, type BadgeState, type DayLog } from "@/lib/achievements";
import Sheet from "@/components/Sheet";
import { Card, SectionTitle } from "@/components/ui";
import { useToast } from "@/components/Toast";
import { t } from "@/lib/t";

const SEEN = "mlp-badges";
const HEX = "50,3 91,26.5 91,73.5 50,97 9,73.5 9,26.5";
const H_COLS = ["log_date", ...METRICS.filter((m) => m.table === "health_logs").map((m) => m.field)].join(",");
const G_COLS = ["log_date", "gratitude", ...METRICS.filter((m) => m.table === "growth_logs").map((m) => m.field)].join(",");

/** A round medal: metal colours by level, the badge's emoji in the middle; grey with a progress ring while locked. */
export function Medal({ emoji, level, pct = 0, size = 64, fresh = false }: { emoji: string; level: number; pct?: number; size?: number; fresh?: boolean }) {
  const metal = LEVEL_METAL[level];
  return (
    <span className={`relative inline-grid place-items-center shrink-0 ${fresh ? "medal-new" : ""}`} style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full overflow-visible">
        {metal ? (
          <>
            <defs>
              <linearGradient id={`m${level}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={metal.from} /><stop offset="1" stopColor={metal.to} /></linearGradient>
            </defs>
            <polygon points={HEX} fill="var(--hard)" transform="translate(4 4)" />
            <polygon points={HEX} fill={`url(#m${level})`} stroke="var(--outline)" strokeWidth="5" strokeLinejoin="round" />
            <polygon points={HEX} fill="rgba(255,255,255,.22)" transform="translate(50 50) scale(.72) translate(-50 -50)" />
          </>
        ) : (
          <>
            <polygon points={HEX} fill="var(--field)" stroke="var(--outline)" strokeWidth="4" strokeDasharray="7 6" strokeLinejoin="round" />
            {pct > 0 && <polygon points={HEX} fill="none" stroke="var(--good)" strokeWidth="5" strokeLinejoin="round" pathLength={100} strokeDasharray={`${pct} 100`} />}
          </>
        )}
      </svg>
            <span className={`relative leading-none ${metal ? "" : "grayscale opacity-40"}`} style={{ fontSize: size * 0.4 }}>{emoji}</span>
      {!metal && <span className="absolute -bottom-0.5 -right-0.5 size-5 rounded-full bg-mustard ring-2 ring-[color:var(--outline)] grid place-items-center text-[10px]">🔒</span>}
    </span>
  );
}

/** Grade chip: metal medal + name + %. */
function GradeCell({ label, pct }: { label: string; pct: number | null }) {
  if (pct === null) return (
    <div className="rounded-2xl bg-segment ring-2 ring-[color:var(--outline)]/40 p-3 flex flex-col gap-1 min-w-0"><p className="text-xs text-muted font-semibold">{label}</p><p className="text-sm text-muted">{t("No logs yet")}</p></div>
  );
  const g = gradeOf(pct), n = nextGrade(pct);
  return (
    <div className="rounded-2xl p-3 flex flex-col gap-1.5 min-w-0 ring-[2.5px] ring-[color:var(--outline)] shadow-[3px_3px_0_var(--hard)]" style={{ background: `color-mix(in srgb, ${g.to} 22%, var(--surface))` }}>
      <p className="text-xs text-muted font-semibold">{label}</p>
      <div className="flex items-center gap-2">
        <span className="size-9 rounded-full grid place-items-center text-lg shrink-0 ring-2 ring-[color:var(--outline)]" style={{ background: `linear-gradient(135deg, ${g.from}, ${g.to})` }} aria-hidden="true">{g.emoji}</span>
        <span className="fitbox flex-1 min-w-0"><span className="block text-[min(0.875rem,14.5cqi)] font-extrabold leading-tight" style={{ color: `color-mix(in srgb, ${g.ink} 70%, var(--ink))` }}>{t(g.label)}</span>
          <span className="block text-sm font-bold tabular-nums">{pct}%</span></span>
      </div>
      <div className="h-2.5 rounded-full bg-field ring-2 ring-[color:var(--outline)] overflow-hidden">
        <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${g.from}, ${g.to})` }} />
      </div>
      <p className="text-[11px] text-muted leading-tight">{n ? t("{n}% more for {g}", { n: n.min - pct, g: t(n.label) }) : t("Top grade!")}</p>
    </div>
  );
}

function BadgeSheet({ s, onClose }: { s: BadgeState; onClose: () => void }) {
  const b = s.badge;
  return (
    <Sheet open title={t(b.label)} onClose={onClose}>
      <div className="flex flex-col items-center gap-2 text-center">
        <Medal emoji={b.emoji} level={s.level} pct={s.pct} size={112} />
        <p className="font-extrabold text-lg">{s.level ? t("{l} earned", { l: t(LEVELS[s.level]) }) : t("Not earned yet")}</p>
        <p className="text-sm text-muted">{t(b.how)}: <b className="text-ink tabular-nums">{s.count.toLocaleString("en-IN")}</b></p>
      </div>
      <ol className="flex flex-col gap-2">
        {b.levels.map((x, i) => {
          const done = s.count >= x, metal = LEVEL_METAL[i + 1]!;
          return (
            <li key={i} className={`flex items-center gap-3 rounded-2xl p-3 ${done ? "bg-good-soft" : "bg-segment"}`}>
              <span className="size-9 rounded-full grid place-items-center text-sm font-extrabold shrink-0" style={{ background: `linear-gradient(135deg, ${metal.from}, ${metal.to})`, color: metal.ink, opacity: done ? 1 : 0.5 }}>{i + 1}</span>
              <span className="flex-1 min-w-0"><span className="block font-bold">{t(LEVELS[i + 1])}</span>
                <span className="block text-xs text-muted">{x.toLocaleString("en-IN")} {t(b.unit)}</span></span>
              <span className={`text-sm font-bold ${done ? "text-good-ink" : "text-muted"}`}>{done ? "✓" : `${Math.min(s.count, x).toLocaleString("en-IN")}/${x.toLocaleString("en-IN")}`}</span>
            </li>
          );
        })}
      </ol>
      <p className="text-xs text-muted text-center">{t("Counted from everything you have logged, using your current daily goals.")}</p>
    </Sheet>
  );
}

/** Health & growth grades (this week, this month), the next badge to aim for, and the badge collection. */
export default function Achievements({ goal, version }: { goal: (m: Metric) => number; version: number }) {
  const [rows, setRows] = useState<{ h: DayLog[]; g: DayLog[] } | null>(null);
  const [open, setOpen] = useState<BadgeState | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [area, setArea] = useState<Area>("health");
  const toast = useToast();
  const toastRef = useRef(toast);
  const today = todayISO();

  useEffect(() => {
    let alive = true;
    const s = createClient();
    Promise.all([
      s.from("health_logs").select(H_COLS).order("log_date").limit(5000),
      s.from("growth_logs").select(G_COLS).order("log_date").limit(5000),
    ]).then(([h, g]) => { if (alive) setRows({ h: (h.data ?? []) as unknown as DayLog[], g: (g.data ?? []) as unknown as DayLog[] }); });
    return () => { alive = false; };
  }, [version]);

  const states = useMemo(() => (rows ? badgeStates(rows.h, rows.g, goal, today) : []), [rows, goal, today]);
  const grades = useMemo(() => (rows ? periodGrades(rows.h, rows.g, goal, today) : null), [rows, goal, today]);

  // Celebrate a badge level reached since the last visit (the first visit only remembers).
  useEffect(() => {
    if (!states.length) return;
    let seen: Record<string, number> | null = null;
    try { seen = JSON.parse(localStorage.getItem(SEEN) ?? "null"); } catch {}
    const now = Object.fromEntries(states.map((s) => [s.badge.key, s.level]));
    try { localStorage.setItem(SEEN, JSON.stringify(now)); } catch {}
    if (!seen) return;
    const up = states.filter((s) => s.level > (seen![s.badge.key] ?? 0));
    if (!up.length) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-off celebration after data loads
    setFresh(new Set(up.map((s) => s.badge.key)));
    toastRef.current(`🏅 ${t("New badge: {b} · {l}", { b: t(up[0].badge.label), l: t(LEVELS[up[0].level]) })}`);
  }, [states]);

  if (!rows || !grades) return <Card className="mb-5"><div className="skel h-40" /></Card>;

  const earned = states.reduce((a, s) => a + s.level, 0);
  const total = BADGES.length * 3;
  const next = states.filter((s) => s.next).sort((a, b) => b.pct - a.pct || (a.next! - a.count) - (b.next! - b.count))[0];
  const shown = states.filter((s) => s.badge.area === area);

  return (
    <>
      <Card className="mb-3 flex flex-col gap-3">
        <SectionTitle title={t("Your grades")} />
        <div className="grid grid-cols-2 gap-2">
          <p className="text-xs font-bold text-muted uppercase tracking-wide">❤️ {t("Health")}</p>
          <p className="text-xs font-bold text-muted uppercase tracking-wide">🌱 {t("Growth")}</p>
          <GradeCell label={t("This week")} pct={grades.week.health} />
          <GradeCell label={t("This week")} pct={grades.week.growth} />
          <GradeCell label={t("This month")} pct={grades.month.health} />
          <GradeCell label={t("This month")} pct={grades.month.growth} />
        </div>
        <details className="text-xs text-muted">
          <summary className="cursor-pointer font-semibold min-h-10 flex items-center">{t("How grades work")}</summary>
          <p className="pb-1">{t("Each day, every goal you reach counts up to 100% (half the water goal = 50%). Health uses your 6 health goals; Growth uses reading, learning, skill practice and the gratitude journal. The grade is the average of the days.")}</p>
          <ul className="flex flex-wrap gap-x-3 gap-y-1">{GRADES.map((g, i) => <li key={g.key}>{g.emoji} {t(g.label)} {g.min}–{GRADES[i + 1] ? GRADES[i + 1].min - 1 : 100}%</li>)}</ul>
        </details>
      </Card>

      <Card className="mb-5 flex flex-col gap-3">
        <SectionTitle title={t("Badge collection")} count={`${earned}/${total}`} />
        {next && (
          <button onClick={() => setOpen(next)} className="tap flex items-center gap-3 rounded-2xl bg-mustard text-[#111] ring-[2.5px] ring-[color:var(--outline)] shadow-[4px_4px_0_var(--hard)] p-3 text-left">
            <Medal emoji={next.badge.emoji} level={0} pct={next.pct} size={52} />
            <span className="flex-1 min-w-0">
              <span className="block text-xs font-bold uppercase tracking-wide">{t("Next badge")}</span>
              <span className="block font-bold truncate">{t(next.badge.label)} · {t(LEVELS[next.level + 1])}</span>
              <span className="block text-xs text-muted">{t("{a} of {b} {u}", { a: next.count.toLocaleString("en-IN"), b: next.next!.toLocaleString("en-IN"), u: t(next.badge.unit) })} · {t("{n} to go", { n: (next.next! - next.count).toLocaleString("en-IN") })}</span>
            </span>
          </button>
        )}
        <div role="tablist" aria-label={t("Badge collection")} className="flex flex-wrap gap-1 bg-surface shadow-card rounded-[1.6rem] p-1">
          {(["health", "growth"] as const).map((a) => (
            <button key={a} role="tab" aria-selected={area === a} onClick={() => setArea(a)}
              className={`tap grow basis-0 whitespace-nowrap min-h-11 rounded-full text-sm px-3 leading-tight ${area === a ? "bg-mustard font-bold text-[#111] ring-2 ring-[#111]" : "font-semibold"}`}>
              {a === "health" ? `❤️ ${t("Health")}` : `🌱 ${t("Growth")}`} <span className="text-xs text-muted font-semibold tabular-nums">{states.filter((s) => s.badge.area === a && s.level > 0).length}/6</span>
            </button>
          ))}
        </div>
        <ul className="stagger grid grid-cols-3 lg:grid-cols-6 gap-x-2 gap-y-4" key={area}>
          {shown.map((s) => (
            <li key={s.badge.key}>
              <button onClick={() => setOpen(s)} className="fitbox tap w-full flex flex-col items-center gap-1.5 text-center min-w-0"
                aria-label={`${t(s.badge.label)}: ${s.level ? t(LEVELS[s.level]) : t("Locked")}`}>
                <Medal emoji={s.badge.emoji} level={s.level} pct={s.pct} size={68} fresh={fresh.has(s.badge.key)} />
                <span className="text-[min(13px,12cqi)] font-bold leading-tight">{t(s.badge.label)}</span>
                <span className={`text-[11px] leading-tight font-semibold ${s.level ? "" : "text-muted"}`} style={s.level ? { color: `color-mix(in srgb, ${LEVEL_METAL[s.level]!.ink} 75%, var(--ink))` } : undefined}>
                  {s.level ? t(LEVELS[s.level]) : `${Math.round(s.pct)}%`}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Card>

      {open && <BadgeSheet s={open} onClose={() => setOpen(null)} />}
    </>
  );
}
