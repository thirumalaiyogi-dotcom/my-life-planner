"use client";
import { Art } from "@/components/art/Art";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Sheet, { field } from "./Sheet";
import { formatLong } from "@/lib/dates";
import { t } from "@/lib/t";

type Hit = { id: string; title: string; task_date: string; done: boolean };

/** Find a task on any day by its title. */
export default function TaskSearch({ onClose, onPick }: { onClose: () => void; onPick: (date: string) => void }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[] | null>(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    let alive = true;
    const id = setTimeout(async () => {
      const safe = term.replace(/[%_\\]/g, (c) => `\\${c}`);
      const { data } = await createClient().from("tasks").select("id,title,task_date,done")
        .ilike("title", `%${safe}%`).order("task_date", { ascending: false }).limit(40);
      if (alive) setHits(data ?? []);
    }, 250);
    return () => { alive = false; clearTimeout(id); };
  }, [q]);

  const list = q.trim().length < 2 ? null : hits;
  return (
    <Sheet open title={t("Search tasks")} onClose={onClose}>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Type a word, e.g. doctor")} className={field} />
      {list && list.length === 0 && <div className="flex flex-col items-center gap-2 py-3"><Art name="search-empty" width={120} className="h-auto w-28" /><p className="text-sm font-semibold text-muted">{t("Nothing found.")}</p></div>}
      {list && list.length > 0 && (
        <ul className="flex flex-col">
          {list.map((h) => (
            <li key={h.id}>
              <button onClick={() => onPick(h.task_date)} className="tap w-full text-left min-h-14 py-2 border-b-2 border-dashed border-line flex flex-col">
                <span className={`font-semibold ${h.done ? "line-through text-faint" : ""}`}>{h.title}</span>
                <span className="self-start mt-1 text-xs font-bold px-2 py-0.5 rounded-full bg-mustard text-[#111] ring-2 ring-[#111]">{formatLong(h.task_date)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}
