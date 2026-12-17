"use client";

import { useEffect, useRef, useState } from "react";
import { Art } from "@/components/art/Art";
import { createPortal } from "react-dom";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "./Toast";
import { t } from "@/lib/t";

const WORK = 25, REST = 5;

/** Pomodoro-style timebox for one task: 25 minutes focus, 5 minutes break. Saves focus minutes on the task. */
export default function FocusTimer({ taskId, title, focusMin, onClose }: { taskId: string; title: string; focusMin: number; onClose: (addedMin: number) => void }) {
  const [mode, setMode] = useState<"work" | "rest">("work");
  const [endAt, setEndAt] = useState(() => Date.now() + WORK * 60000);
  const [pausedLeft, setPausedLeft] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [added, setAdded] = useState(0);
  const toast = useToast();

  const left = Math.max(0, pausedLeft ?? endAt - now);
  const total = (mode === "work" ? WORK : REST) * 60000;

  // Latest values for the ticking interval.
  const live = useRef({ mode, endAt, pausedLeft, added });
  useEffect(() => { live.current = { mode, endAt, pausedLeft, added }; });

  async function save(min: number) {
    if (min <= 0) return;
    const before = live.current.added;
    setAdded(before + min);
    live.current.added = before + min;
    await createClient().from("tasks").update({ focus_min: focusMin + before + min }).eq("id", taskId);
  }

  useEffect(() => {
    const id = setInterval(() => {
      const n = Date.now();
      setNow(n);
      const cur = live.current;
      if (cur.pausedLeft !== null || n < cur.endAt) return;
      // Session finished: save, buzz, switch work ⇄ break.
      try { navigator.vibrate?.([200, 100, 200]); } catch {}
      if (cur.mode === "work") {
        save(WORK);
        toast(t("Focus done! Take a 5 minute break."));
        cur.mode = "rest"; cur.endAt = n + REST * 60000;
      } else {
        toast(t("Break over. Ready for the next round?"));
        cur.mode = "work"; cur.endAt = n + WORK * 60000;
      }
      setMode(cur.mode);
      setEndAt(cur.endAt);
    }, 500);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one interval for the timer's life
  }, []);

  function pause() {
    if (pausedLeft === null) setPausedLeft(endAt - Date.now());
    else { setEndAt(Date.now() + pausedLeft); setPausedLeft(null); }
  }

  async function stop() {
    let extra = 0;
    if (mode === "work") extra = Math.floor((total - left) / 60000);
    if (extra > 0) await save(extra);
    onClose(added + extra);
  }

  const mm = String(Math.floor(left / 60000)).padStart(2, "0");
  const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, "0");
  const pct = 1 - left / total;
  const c = 2 * Math.PI * 120;

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={t("Focus timer")}
      className={`fixed inset-0 z-[65] flex flex-col items-center justify-center gap-5 p-6 text-[#111] ${mode === "work" ? "bg-[#ffc93c]" : "bg-[#9be27a]"}`}>
      <Art name={mode === "work" ? "arun-study" : "priya-coffee"} width={mode === "work" ? 210 : 150} className="h-auto max-h-36 w-auto" />
      <p className="text-sm font-bold uppercase tracking-widest text-[#111]/75">{mode === "work" ? t("Focus") : t("Break")}</p>
      <p className="text-xl font-extrabold text-center max-w-sm break-words">{title}</p>
      <div className="relative">
        <svg width="260" height="260" viewBox="0 0 260 260" aria-hidden="true">
          <circle cx="130" cy="130" r="120" fill="none" stroke="#fff8e7" strokeWidth="12" />
          <circle cx="130" cy="130" r="120" fill="none" stroke="#111" strokeWidth="12" strokeLinecap="round"
            strokeDasharray={`${pct * c} ${c}`} transform="rotate(-90 130 130)" style={{ transition: "stroke-dasharray 500ms linear" }} />
        </svg>
        <p className="absolute inset-0 grid place-items-center text-6xl font-number tabular-nums" aria-live="off">{mm}:{ss}</p>
      </div>
      <p className="text-sm font-semibold text-[#111]/80">{t("Focused on this task: {n} min", { n: focusMin + added })}</p>
      <div className="flex gap-3">
        <button onClick={pause} className="tap h-14 px-7 rounded-full bg-[#fff8e7] ring-[2.5px] ring-[#111] shadow-[4px_4px_0_#111] font-extrabold">{pausedLeft === null ? t("Pause") : t("Resume")}</button>
        <button onClick={stop} className="tap h-14 px-7 rounded-full bg-[#111] text-[#fff8e7] font-extrabold">{t("Stop")}</button>
      </div>
      <p className="text-xs text-[#111]/70 text-center max-w-xs">{t("Keep this screen open. Put your phone face down and do only this one thing.")}</p>
    </div>,
    document.body,
  );
}
