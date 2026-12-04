import { t } from "@/lib/t";

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`bg-surface rounded-3xl p-4 ${className}`}>{children}</div>;
}

export function ProgressBar({ value, color = "bg-brand", label }: { value: number; color?: string; label: string }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="h-2 rounded bg-line" role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-2 rounded ${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function PageHeader({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <header className="flex items-center justify-between gap-3 mb-4">
      <div>
        {sub && <p className="text-[13px] text-muted font-medium">{sub}</p>}
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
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
