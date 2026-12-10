"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { addDays } from "@/lib/dates";
import { useToast } from "./Toast";
import { t } from "@/lib/t";

type Old = { id: string; title: string; task_date: string };

/** "3 unfinished tasks from earlier days · Move to today". Repeating tasks are left out: they come back on their own. */
export default function CarryOver({ today, onMoved }: { today: string; onMoved: () => void }) {
  const [old, setOld] = useState<Old[]>([]);
  const [open, setOpen] = useState(false);
  const toast = useToast();

  const load = useCallback(async () => {
    const { data } = await createClient().from("tasks").select("id,title,task_date")
      .lt("task_date", today).gte("task_date", addDays(today, -30)).eq("done", false).eq("repeat", "none").order("task_date").limit(50);
    setOld(data ?? []);
  }, [today]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data load
    load();
  }, [load]);

  async function move(ids: string[]) {
    setOld((p) => p.filter((x) => !ids.includes(x.id)));
    await createClient().from("tasks").update({ task_date: today, reminded_at: null }).in("id", ids);
    toast(t("Moved to today"));
    onMoved();
  }

  async function dismiss(id: string) {
    setOld((p) => p.filter((x) => x.id !== id));
    await createClient().from("tasks").update({ done: true }).eq("id", id);
  }

  if (old.length === 0) return null;
  return (
    <section className="mt-4 rounded-3xl bg-warn-soft p-4 flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <span className="text-2xl" aria-hidden="true">⏳</span>
        <p className="flex-1 min-w-0 font-bold text-sm">{t("{n} unfinished tasks from earlier days", { n: old.length })}</p>
        <button onClick={() => setOpen((o) => !o)} className="tap min-h-12 px-2 text-sm font-semibold text-muted">{open ? t("Hide") : t("See")}</button>
      </div>
      {open && (
        <ul className="flex flex-col">
          {old.map((x) => (
            <li key={x.id} className="flex items-center gap-2 py-1.5 border-b border-black/5 last:border-b-0">
              <span className="flex-1 min-w-0 text-sm"><span className="font-semibold break-words">{x.title}</span> <span className="text-muted text-xs">· {x.task_date.slice(8)}/{x.task_date.slice(5, 7)}</span></span>
              <button onClick={() => dismiss(x.id)} className="tap min-h-12 px-2 text-xs font-bold text-muted">{t("Mark done")}</button>
              <button onClick={() => move([x.id])} className="tap min-h-12 px-3 rounded-xl bg-surface text-xs font-bold text-brand">{t("Today")}</button>
            </li>
          ))}
        </ul>
      )}
      <button onClick={() => move(old.map((x) => x.id))} className="tap h-12 rounded-2xl bg-surface font-bold text-brand">{t("Move all to today")}</button>
    </section>
  );
}
