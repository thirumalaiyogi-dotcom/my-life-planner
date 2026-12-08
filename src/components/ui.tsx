import Link from "next/link";
import { t } from "@/lib/t";

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`bg-surface rounded-3xl p-4 shadow-card ${className}`}>{children}</div>;
}

export function ProgressBar({ value, color = "bg-brand", label }: { value: number; color?: string; label: string }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="h-2 rounded-full bg-line overflow-hidden" role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-2 rounded-full ${color} transition-[width] duration-500`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function PageHeader({ title, sub, action, back }: { title: string; sub?: string; action?: React.ReactNode; back?: string }) {
  return (
    <header className="flex items-center justify-between gap-3 mb-5">
      <div className="flex items-center gap-2 min-w-0">
        {back && (
          <Link href={back} aria-label={t("Back")} className="tap size-11 -ml-2 rounded-full grid place-items-center text-ink hover:bg-segment shrink-0">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
          </Link>
        )}
        <div className="min-w-0">
          {sub && <p className="text-sm text-muted font-medium">{sub}</p>}
          <h1 className="text-[1.65rem] leading-tight font-extrabold tracking-tight">{title}</h1>
        </div>
      </div>
      {action}
    </header>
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

/** Friendly message for a list with nothing in it yet. */
export function EmptyState({ emoji, title, text, action }: { emoji: string; title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center text-center gap-2 py-6 px-4">
      <span className="text-4xl" aria-hidden="true">{emoji}</span>
      <p className="font-bold">{title}</p>
      {text && <p className="text-sm text-muted max-w-xs">{text}</p>}
      {action}
    </div>
  );
}

/** Rows of grey blocks shown while a list loads. */
export function LoadingRows({ rows = 3 }: { rows?: number }) {
  return (
    <div className="animate-pulse flex flex-col gap-2.5" aria-busy="true" aria-label={t("Loading…")}>
      {Array.from({ length: rows }, (_, i) => <div key={i} className="h-16 rounded-2xl bg-segment" />)}
    </div>
  );
}

/** Segmented control (tabs). */
export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="grid bg-segment rounded-2xl p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map(([k, l]) => (
        <button key={k} role="tab" aria-selected={value === k} onClick={() => onChange(k)}
          className={`tap min-h-10 px-2 rounded-xl text-sm leading-tight ${value === k ? "bg-surface font-bold text-ink shadow-card" : "text-muted font-semibold"}`}>
          {l}
        </button>
      ))}
    </div>
  );
}

/** ‹ date › control for moving between days. */
export function DayStepper({ label, onPrev, onNext, nextDisabled, sub }: { label: string; onPrev: () => void; onNext: () => void; nextDisabled?: boolean; sub?: React.ReactNode }) {
  const btn = "tap size-11 rounded-full grid place-items-center text-brand hover:bg-brand-soft disabled:opacity-30";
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
