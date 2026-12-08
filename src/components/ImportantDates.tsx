"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { ImportantDate } from "@/lib/types";
import Sheet, { Pills, field, labelCls } from "./Sheet";
import { EmptyState } from "./ui";
import { useToast } from "./Toast";
import { KIND_EMOJI, nextOccurrence } from "./HomeCards";
import { formatLong, todayISO } from "@/lib/dates";
import { t } from "@/lib/t";

type Kind = ImportantDate["kind"];
export const KIND_COLOR: Record<Kind, string> = { birthday: "pink", anniversary: "violet", trip: "blue", exam: "amber", event: "teal", other: "green" };
const KINDS: [Kind, string][] = [["birthday", "Birthday"], ["anniversary", "Anniversary"], ["trip", "Trip"], ["exam", "Exam"], ["event", "Event"], ["other", "Other"]];

/** Which important dates fall on a day (yearly ones match by month-day; trips cover start → end). */
export function datesOn(list: ImportantDate[], iso: string): ImportantDate[] {
  return list.filter((d) => {
    if (d.yearly) return d.start_date.slice(5) === iso.slice(5) && iso >= d.start_date.slice(0, 4) + "-01-01";
    return iso >= d.start_date && iso <= (d.end_date ?? d.start_date);
  });
}

function DateSheet({ d, onClose, onSaved }: { d?: ImportantDate; onClose: () => void; onSaved: () => void }) {
  const [title, setTitle] = useState(d?.title ?? "");
  const [kind, setKind] = useState<Kind>(d?.kind ?? "birthday");
  const [start, setStart] = useState(d?.start_date ?? todayISO());
  const [end, setEnd] = useState(d?.end_date ?? "");
  const [yearly, setYearly] = useState(d?.yearly ?? true);
  const [remind, setRemind] = useState(d?.remind ?? true);
  const [err, setErr] = useState("");

  function pickKind(k: Kind) {
    setKind(k);
    if (!d) setYearly(k === "birthday" || k === "anniversary");
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const row = { title: title.trim(), kind, start_date: start, end_date: end && end > start ? end : null, yearly, remind, notified_on: null };
    const s = createClient();
    const { error } = d ? await s.from("important_dates").update(row).eq("id", d.id) : await s.from("important_dates").insert(row);
    if (error) return setErr(error.message);
    onSaved();
    onClose();
  }

  const showEnd = kind === "trip" || kind === "exam" || kind === "event";
  return (
    <Sheet open title={d ? t("Edit date") : t("Add important date")} onClose={onClose}>
      <form onSubmit={save} className="flex flex-col gap-4">
        <div className={labelCls}>{t("What is it?")}
          <Pills value={kind} onChange={pickKind} label={t("What is it?")} options={KINDS.map(([k, l]) => [k, `${KIND_EMOJI[k]} ${t(l)}`])} />
        </div>
        <label className={labelCls}>{t("Title")}
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required placeholder={t("e.g. Amma's birthday, Trip to Ooty")} className={field} />
        </label>
        <div className={`grid ${showEnd ? "grid-cols-2" : ""} gap-3`}>
          <label className={labelCls}>{showEnd ? t("From") : t("Date")}
            <input type="date" value={start} onChange={(e) => setStart(e.target.value || start)} className={field} />
          </label>
          {showEnd && (
            <label className={labelCls}>{t("To (optional)")}
              <input type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value)} className={field} />
            </label>
          )}
        </div>
        <button type="button" role="switch" aria-checked={yearly} onClick={() => setYearly((v) => !v)}
          className={`tap min-h-12 rounded-2xl px-4 flex items-center justify-between font-semibold ${yearly ? "bg-brand-soft text-brand" : "bg-segment text-muted"}`}>
          {t("Every year")}<span>{yearly ? "✓" : ""}</span>
        </button>
        <button type="button" role="switch" aria-checked={remind} onClick={() => setRemind((v) => !v)}
          className={`tap min-h-12 rounded-2xl px-4 flex items-center justify-between font-semibold ${remind ? "bg-brand-soft text-brand" : "bg-segment text-muted"}`}>
          🔔 {t("Remind me the day before and on the day")}<span>{remind ? "✓" : ""}</span>
        </button>
        {err && <p role="alert" className="text-sm text-bad">{err}</p>}
        <button className="tap h-12 rounded-2xl bg-brand text-white font-bold">{t("Save")}</button>
      </form>
    </Sheet>
  );
}

/** Upcoming important dates with add / edit / delete. */
export default function ImportantDates({ list, onChange }: { list: ImportantDate[]; onChange: () => void }) {
  const [editing, setEditing] = useState<ImportantDate | "new" | null>(null);
  const toast = useToast();
  const today = todayISO();
  const sorted = list.map((d) => ({ d, on: nextOccurrence(d, today) }))
    .sort((a, b) => Number(a.on < today) - Number(b.on < today) || a.on.localeCompare(b.on));

  async function remove(d: ImportantDate) {
    await createClient().from("important_dates").delete().eq("id", d.id);
    onChange();
    toast(t("Date deleted"), "success", { label: t("Undo"), run: async () => { await createClient().from("important_dates").insert(d); onChange(); } });
  }

  const days = (on: string) => Math.round((new Date(on + "T00:00").getTime() - new Date(today + "T00:00").getTime()) / 86400000);
  return (
    <div className="flex flex-col gap-2.5">
      <button onClick={() => setEditing("new")} className="tap h-12 rounded-2xl bg-brand text-white font-bold">+ {t("Add important date")}</button>
      {sorted.length === 0 ? (
        <EmptyState emoji="🎂" title={t("No important dates yet.")} text={t("Add birthdays, anniversaries, trips and exams. We'll remind you.")} />
      ) : (
        <ul className="flex flex-col gap-2">
          {sorted.map(({ d, on }) => {
            const c = KIND_COLOR[d.kind];
            const n = days(on);
            return (
              <li key={d.id} className="flex items-center gap-3 rounded-2xl p-3" style={{ background: `var(--hc-${c})` }}>
                <button onClick={() => setEditing(d)} className="flex-1 min-w-0 flex items-center gap-3 text-left min-h-11">
                  <span className="size-11 shrink-0 rounded-xl grid place-items-center text-xl bg-surface/70" aria-hidden="true">{KIND_EMOJI[d.kind]}</span>
                  <span className="min-w-0">
                    <span className="block font-bold break-words">{d.title}</span>
                    <span className="block text-xs text-muted">
                      {formatLong(on)}{d.end_date && !d.yearly ? ` → ${d.end_date.slice(8)}/${d.end_date.slice(5, 7)}` : ""}{d.yearly ? ` · ${t("Every year")}` : ""}
                    </span>
                  </span>
                </button>
                <span className="shrink-0 text-xs font-extrabold px-2 py-1 rounded-lg bg-surface/70" style={{ color: `var(--hc-${c}-s)` }}>
                  {n < 0 ? t("Done") : n === 0 ? t("Today!") : n === 1 ? t("Tomorrow") : t("in {n} days", { n })}
                </span>
                <button onClick={() => remove(d)} aria-label={t("Delete {x}", { x: d.title })} className="tap size-9 shrink-0 rounded-full grid place-items-center text-faint hover:text-bad">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {editing && <DateSheet d={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} onSaved={onChange} />}
    </div>
  );
}

