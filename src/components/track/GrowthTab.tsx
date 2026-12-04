"use client";

import { useDailyLog } from "@/hooks/useDailyLog";
import { Card } from "@/components/ui";
import { NumberField, SaveStatus, TextField } from "./fields";
import { t } from "@/lib/t";

const EMPTY = {
  reading_pages: 0, book_title: "", learning_min: 0, learning_topic: "",
  skill_min: 0, skill_name: "", gratitude: "", reflection: "",
};

export default function GrowthTab({ date }: { date: string }) {
  const { row, loading, status, change, persist } = useDailyLog("growth_logs", date, EMPTY);
  if (loading) return <p className="text-muted">{t("Loading…")}</p>;
  const s = (v: unknown) => (typeof v === "string" ? v : "");

  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-end"><SaveStatus status={status} /></div>
      <Card className="flex flex-col gap-1">
        <h2 className="font-bold mb-1">{t("Reading")}</h2>
        <NumberField label="Pages read" suffix="pages" max={5000} value={row.reading_pages} onChange={(v) => change({ reading_pages: v }, false)} onCommit={persist} />
        <TextField label="Book" placeholder="Book title" value={s(row.book_title)} onChange={(v) => change({ book_title: v }, false)} onCommit={persist} />
      </Card>
      <Card className="flex flex-col gap-1">
        <h2 className="font-bold mb-1">{t("Learning")}</h2>
        <NumberField label="Time spent" suffix="min" max={1440} value={row.learning_min} onChange={(v) => change({ learning_min: v }, false)} onCommit={persist} />
        <TextField label="Topic" placeholder="What did you learn?" value={s(row.learning_topic)} onChange={(v) => change({ learning_topic: v }, false)} onCommit={persist} />
      </Card>
      <Card className="flex flex-col gap-1">
        <h2 className="font-bold mb-1">{t("Skill practice")}</h2>
        <NumberField label="Practice time" suffix="min" max={1440} value={row.skill_min} onChange={(v) => change({ skill_min: v }, false)} onCommit={persist} />
        <TextField label="Skill" placeholder="Guitar, coding, speaking…" value={s(row.skill_name)} onChange={(v) => change({ skill_name: v }, false)} onCommit={persist} />
      </Card>
      <Card className="flex flex-col gap-3">
        <TextField multiline label="Gratitude journal" placeholder="3 things I'm grateful for today…" value={s(row.gratitude)} onChange={(v) => change({ gratitude: v }, false)} onCommit={persist} />
        <TextField multiline label="Daily reflection" placeholder="What went well? What can I improve tomorrow?" value={s(row.reflection)} onChange={(v) => change({ reflection: v }, false)} onCommit={persist} />
      </Card>
    </div>
  );
}
