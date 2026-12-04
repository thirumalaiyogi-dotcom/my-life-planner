"use client";

import { useEffect, useState } from "react";
import { t } from "@/lib/t";

export type ThemePref = "system" | "light" | "dark";
const KEY = "mlp-theme";

/** Runs in <head> before the page paints, so there is no flash of the wrong theme. */
export const THEME_SCRIPT = `try{var p=localStorage.getItem('${KEY}');var d=p==='dark'||(p!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=d?'dark':'light'}catch(e){}`;

function readPref(): ThemePref {
  try {
    const p = localStorage.getItem(KEY);
    return p === "light" || p === "dark" ? p : "system";
  } catch { return "system"; }
}

function apply(pref: ThemePref) {
  const dark = pref === "dark" || (pref === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}

/** Follows the phone's light/dark setting while the preference is "Auto". */
export function ThemeSync() {
  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const fn = () => { if (readPref() === "system") apply("system"); };
    mq.addEventListener("change", fn);
    return () => mq.removeEventListener("change", fn);
  }, []);
  return null;
}

export function ThemeSwitch() {
  const [pref, setPref] = useState<ThemePref>(readPref);
  function choose(p: ThemePref) {
    setPref(p);
    try { localStorage.setItem(KEY, p); } catch {}
    apply(p);
  }
  const opts: [ThemePref, string][] = [["system", "Auto"], ["light", "Light"], ["dark", "Dark"]];
  return (
    <div role="group" aria-label={t("Appearance")} className="inline-grid grid-cols-3 bg-segment rounded-xl p-1">
      {opts.map(([p, label]) => (
        <button key={p} type="button" onClick={() => choose(p)} aria-pressed={pref === p}
          className={`h-9 px-3 rounded-lg text-sm ${pref === p ? "bg-surface font-bold text-ink" : "text-muted font-semibold"}`}>
          {t(label)}
        </button>
      ))}
    </div>
  );
}

/** Reads a theme colour (for charts drawn with SVG attributes). */
export function cssVar(name: string, fallback: string) {
  if (typeof window === "undefined") return fallback;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}
