"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { _setCurrent, getLang, LANG_KEY, onLangChange, setLang, t, type Lang } from "./t";

/** Holds the chosen language and remounts the tree when it changes, so every t() call re-runs. */
export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setL] = useState<Lang>("en");
  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(LANG_KEY); } catch {}
    const initial: Lang = saved === "ta" || saved === "en" ? saved : navigator.language.startsWith("ta") ? "ta" : "en";
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the saved language once on mount
    setL(initial);
    return onLangChange(setL);
  }, []);
  _setCurrent(lang);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  return <div key={lang} className="contents">{children}</div>;
}

function changeLang(l: Lang) {
  setLang(l);
  // Keep reminder notifications in the same language (no-op when signed out).
  createClient().from("reminder_settings").update({ lang: l }).neq("lang", l).then(() => {}, () => {});
}

export function LangSwitch({ className = "" }: { className?: string }) {
  const l = getLang();
  return (
    <div role="group" aria-label={t("Language")} className={`inline-grid grid-cols-2 gap-1 bg-surface shadow-card rounded-full p-1 ${className}`}>
      {(["en", "ta"] as Lang[]).map((x) => (
        <button key={x} type="button" onClick={() => changeLang(x)} aria-pressed={l === x}
          className={`min-h-11 px-4 rounded-full text-sm font-display ${l === x ? "bg-mustard text-[#111] font-bold ring-2 ring-[#111]" : "text-ink font-semibold"}`}>
          {x === "en" ? "English" : "தமிழ்"}
        </button>
      ))}
    </div>
  );
}
