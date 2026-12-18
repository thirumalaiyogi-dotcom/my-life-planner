"use client";

import { useEffect, useState } from "react";
import { t } from "@/lib/t";

export type ThemePref = "system" | "light" | "dark";
const KEY = "mlp-theme";
const TEXT_KEY = "mlp-text";

/** Runs in <head> before the page paints, so there is no flash of the wrong theme. */
export const THEME_SCRIPT = `try{var p=localStorage.getItem('${KEY}');var d=p==='dark'||(p!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=d?'dark':'light';var z=localStorage.getItem('${TEXT_KEY}');if(z==='lg'||z==='xl')document.documentElement.dataset.text=z}catch(e){}`;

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
    <div role="group" aria-label={t("Appearance")} className="flex flex-wrap gap-1 bg-surface shadow-card rounded-[1.6rem] p-1">
      {opts.map(([p, label]) => (
        <button key={p} type="button" onClick={() => choose(p)} aria-pressed={pref === p}
          className={`grow min-h-11 px-3.5 rounded-full text-sm leading-tight whitespace-nowrap ${pref === p ? "bg-mustard text-[#111] font-bold ring-2 ring-[#111]" : "text-ink font-semibold"}`}>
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

export type TextSize = "md" | "lg" | "xl";

function applyText(z: TextSize) {
  const root = document.documentElement;
  if (z === "md") root.removeAttribute("data-text"); else root.setAttribute("data-text", z);
}

/** Normal / Large / Extra large text for people who find the app hard to read. */
export function TextSizeSwitch() {
  const [size, setSize] = useState<TextSize>(() => {
    try { const z = localStorage.getItem(TEXT_KEY); return z === "lg" || z === "xl" ? z : "md"; } catch { return "md"; }
  });
  function choose(z: TextSize) {
    setSize(z);
    try { localStorage.setItem(TEXT_KEY, z); } catch {}
    applyText(z);
  }
  const opts: [TextSize, string, string][] = [["md", "Normal", "text-xs"], ["lg", "Large", "text-base"], ["xl", "Extra large", "text-xl"]];
  return (
    <div role="group" aria-label={t("Text size")} className="flex flex-wrap gap-1.5">
      {opts.map(([z, label, cls]) => (
        <button key={z} type="button" onClick={() => choose(z)} aria-pressed={size === z} aria-label={t(label)}
          className={`grow min-h-11 min-w-12 px-3 rounded-full font-bold whitespace-nowrap ring-2 ring-[color:var(--outline)] ${cls} ${size === z ? "bg-mustard text-[#111]" : "bg-field text-ink"}`}>
          {t("Aa")}<span className="sr-only"> {t(label)}</span>
        </button>
      ))}
    </div>
  );
}
