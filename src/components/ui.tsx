"use client";

import Link from "next/link";
import { t } from "@/lib/t";
import Icon, { type IconName } from "@/components/Icon";
import HelpButton from "@/components/HelpButton";
import { Art, Avatar, type ArtName } from "@/components/art/Art";

export function Card({ children, className = "", tour }: { children: React.ReactNode; className?: string; tour?: string }) {
  return <div data-tour={tour} className={`bg-surface rounded-3xl p-4 shadow-card ${className}`}>{children}</div>;
}

export function ProgressBar({ value, color = "bg-brand", label }: { value: number; color?: string; label: string }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="h-3 rounded-full bg-field ring-2 ring-[color:var(--outline)] overflow-hidden" role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full rounded-full ${color} transition-[width] duration-500`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function PageHeader({ title, sub, action, back, avatar }: { title: string; sub?: string; action?: React.ReactNode; back?: string; /** Shrink a long title on narrow phones so it never runs under the buttons. */ fit?: boolean; /** Show the person's avatar (links to Profile) before the title. */ avatar?: boolean }) {
  // Goals, Reports and the weekly review open from Profile, so "back" goes there.
  const to = back === "/progress" ? "/profile" : back;
  return (
    // Back/avatar · title · buttons. When the text is big for the screen, the title gets its own line (never cut).
    <header className="@container mb-5"><div className={`grid items-center gap-x-2 gap-y-2 ${to || avatar ? "grid-cols-[auto_1fr_auto] @max-[19rem]:grid-cols-[auto_1fr]" : "grid-cols-[1fr_auto]"}`}>
      {(to || avatar) && <div className="flex items-center gap-2">
        {to && (
          <Link href={to} aria-label={t("Back")} className="tap size-12 -ml-2 rounded-full grid place-items-center text-ink hover:bg-segment shrink-0">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
          </Link>
        )}
        {avatar && <Link href="/profile" aria-label={t("Profile")} className="tap shrink-0 rounded-full shadow-card"><Avatar size={52} ring={false} /></Link>}
      </div>}
      <div className={`fitbox min-w-0 ${to || avatar ? "@max-[19rem]:col-span-2 @max-[19rem]:order-last" : ""}`}>
        {sub && <p className="text-sm text-muted font-medium">{sub}</p>}
        {/* The title shrinks (never breaks a word) when its space is small. */}
        <h1 className={`${avatar ? "text-[min(1.9rem,13cqi)]" : "text-[min(1.65rem,13cqi)]"} leading-tight font-bold tracking-tight`}>{title}</h1>
      </div>
      <div className="flex items-center gap-1 shrink-0 justify-self-end"><HelpButton />{action}</div>
    </div></header>
  );
}

const priorityStyle = {
  high: "text-bad bg-bad-soft",
  medium: "text-warn bg-warn-soft",
  low: "text-muted bg-line",
} as const;

export function PriorityChip({ p }: { p: keyof typeof priorityStyle }) {
  return (
    <span className={`text-[11px] font-bold px-2 py-1 rounded-lg capitalize ${priorityStyle[p]}`}>{t(p)}</span>
  );
}

export function ComingSoon({ title, items }: { title: string; items: string[] }) {
  return (
    <>
      <PageHeader title={title} />
      <Card className="flex flex-col gap-3">
        <p className="font-semibold">Coming in the next build phase</p>
        <ul className="list-disc pl-5 text-muted text-sm flex flex-col gap-1">
          {items.map((i) => <li key={i}>{i}</li>)}
        </ul>
      </Card>
    </>
  );
}

/** Section heading used inside every page, so all sections look the same. */
/** Section header in the Apple style: plain bold title + quiet count, action on the right. `icon` is kept for callers but no longer drawn. */
export function SectionTitle({ title, count, action, className = "" }: { icon?: IconName; title: React.ReactNode; count?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={`flex items-end justify-between gap-3 mb-2 px-1 ${className}`}>
      <h2 className="flex-1 min-w-0 text-[19px] leading-tight font-bold tracking-tight break-words">
        {title}
        {count != null && <span className="inline-block ml-2 text-muted font-medium text-[15px] tabular-nums">{count}</span>}
      </h2>
      {action && <div className="shrink-0 whitespace-nowrap text-[15px]">{action}</div>}
    </div>
  );
}

/** Pictures for empty lists, picked from the list's icon. */
const EMPTY_ART: Partial<Record<IconName, ArtName>> = {
  calendar: "priya-freeday", party: "priya-cheer", leaf: "arun-thumbs", target: "arun-stairs", wallet: "arun-beanbag", hands: "arun-beanbag", inbox: "arun-beanbag",
};

/** Friendly message for a list with nothing in it yet: a character drawing, one line of help and one button. */
export function EmptyState({ icon = "inbox", art, title, text, action }: { icon?: IconName; art?: ArtName; emoji?: string; title: string; text?: string; action?: React.ReactNode }) {
  const pic = art ?? EMPTY_ART[icon] ?? "arun-beanbag";
  return (
    <div className="flex flex-col items-center text-center gap-2 py-5 px-4 fade-up">
      <Art name={pic} width={150} className="h-auto max-h-36 w-auto mb-1" />
      <p className="font-bold text-ink">{title}</p>
      {text && <p className="text-sm text-muted max-w-xs leading-relaxed">{text}</p>}
      {action}
    </div>
  );
}

/** Rows shaped like list items (circle + two lines) shown while a list loads. */
export function LoadingRows({ rows = 3 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-2.5" aria-busy="true" aria-label={t("Loading…")}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-2xl bg-surface p-3">
          <div className="skel size-10 !rounded-full shrink-0" />
          <div className="flex-1 flex flex-col gap-2"><div className="skel h-3.5" style={{ width: `${70 - i * 12}%` }} /><div className="skel h-2.5 w-1/3" /></div>
        </div>
      ))}
    </div>
  );
}

/** Segmented control (tabs). */
export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="grid bg-surface shadow-card rounded-[1.6rem] p-1 gap-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map(([k, l]) => (
        <button key={k} role="tab" aria-selected={value === k} onClick={() => onChange(k)}
          className={`fitbox tap min-h-11 px-1.5 py-1 rounded-full leading-tight ${value === k ? "bg-mustard text-[#111] font-bold ring-2 ring-[#111]" : "text-ink font-semibold"}`}>
          <span className="block text-[max(10.5px,min(0.875rem,16cqi))]">{l}</span>
        </button>
      ))}
    </div>
  );
}

/** ‹ date › control for moving between days. */
export function DayStepper({ label, onPrev, onNext, nextDisabled, sub }: { label: string; onPrev: () => void; onNext: () => void; nextDisabled?: boolean; sub?: React.ReactNode }) {
  const btn = "tap size-12 rounded-full grid place-items-center text-brand hover:bg-brand-soft disabled:opacity-30";
  return (
    <div className="flex items-center justify-between bg-surface shadow-card rounded-2xl px-1.5 py-1">
      <button onClick={onPrev} aria-label={t("Previous")} className={btn}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
      </button>
      <div className="text-center min-w-0"><p className="font-bold truncate">{label}</p>{sub}</div>
      <button onClick={onNext} disabled={nextDisabled} aria-label={t("Next")} className={btn}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
      </button>
    </div>
  );
}

/** On/off row with a sliding switch, used for settings-like choices. */
export function SwitchRow({ on, onChange, label, icon }: { on: boolean; onChange: (v: boolean) => void; label: React.ReactNode; icon?: IconName }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)}
      className="tap min-h-12 w-full rounded-2xl px-1 py-2 flex items-center gap-3 text-left font-semibold text-ink">
      {icon && <span className="size-10 shrink-0 rounded-xl bg-[#bff0a0] text-[#111] ring-2 ring-[#111] grid place-items-center" aria-hidden="true"><Icon name={icon} size={19} /></span>}
      <span className="flex-1 min-w-0">{label}</span>
      <span aria-hidden="true" className={`relative shrink-0 h-7 w-12 rounded-full ring-2 ring-[#111] transition-colors duration-200 ${on ? "bg-good" : "bg-field"}`}>
        <span className={`absolute top-0.5 left-0.5 size-6 rounded-full bg-white ring-2 ring-[#111] transition-transform duration-200 ${on ? "translate-x-5" : ""}`} />
      </span>
    </button>
  );
}

/** Two or three tabs that switch between related screens (e.g. Habits | Health). */
/** The three tabs on top of Habits / Health & growth / Friends. */
export const HABIT_TABS = (): [string, string][] => [["/habits", t("Daily habits")], ["/track", t("Health & growth")], ["/friends", t("Friends")]];

export function SubTabs({ items, current, label }: { items: [string, string][]; current: string; label: string }) {
  return (
    <nav aria-label={label} className="grid bg-surface shadow-card rounded-[1.6rem] p-1 gap-1 mb-5" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
      {items.map(([href, text]) => (
        <Link key={href} href={href} aria-current={href === current ? "page" : undefined}
          className={`fitbox tap min-h-11 px-1.5 py-1 rounded-full leading-tight grid place-items-center text-center ${href === current ? "bg-mustard text-[#111] font-bold ring-2 ring-[#111]" : "text-ink font-semibold"}`}>
          <span className="text-[max(10.5px,min(0.875rem,16cqi))]">{text}</span>
        </Link>
      ))}
    </nav>
  );
}
