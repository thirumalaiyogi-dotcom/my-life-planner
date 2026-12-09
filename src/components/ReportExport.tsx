"use client";

import { useEffect, useState } from "react";
import { t } from "@/lib/t";
import { haptic } from "@/lib/haptic";
import { canShareFiles, canvasToPdf, canvasToPng, renderReport, renderStory, saveBlob, shareBlob, type ReportDoc, type StoryDoc } from "@/lib/reportExport";

type Kind = "story" | "png" | "pdf" | "share";

/** "Save image", "Save PDF" and (on phones that allow it) "Share" for the report on screen. */
export default function ReportExport({ build, buildStory, fileName }: { build: () => ReportDoc; buildStory: () => StoryDoc; fileName: string }) {
  const [busy, setBusy] = useState<Kind | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [share, setShare] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser feature check after mount
    setShare(canShareFiles());
  }, []);

  async function run(kind: Kind) {
    if (busy) return;
    setBusy(kind); setMsg(null); haptic("tap");
    try {
      if (kind === "story") {
        const png = await canvasToPng(await renderStory(buildStory()));
        let shared = false;
        try { shared = await shareBlob(png, fileName + "-status.png", "My Life Planner"); } catch (e) { if ((e as Error).name === "AbortError") shared = true; else throw e; }
        if (!shared) { saveBlob(png, fileName + "-status.png"); setMsg({ ok: true, text: t("Image saved to your downloads.") }); }
        haptic("success");
        return;
      }
      const doc = build();
      const canvas = await renderReport(doc);
      if (kind === "pdf") {
        saveBlob(await canvasToPdf(canvas), fileName + ".pdf");
        setMsg({ ok: true, text: t("PDF saved to your downloads.") });
      } else {
        const png = await canvasToPng(canvas);
        if (kind === "share") {
          try { await shareBlob(png, fileName + ".png", doc.title); } catch (e) { if ((e as Error).name !== "AbortError") throw e; }
        } else {
          saveBlob(png, fileName + ".png");
          setMsg({ ok: true, text: t("Image saved to your downloads.") });
        }
      }
      haptic("success");
    } catch {
      setMsg({ ok: false, text: t("Could not save. Please try again.") });
    } finally {
      setBusy(null);
    }
  }

  const btn = "tap min-h-12 flex-1 min-w-[8.5rem] px-4 rounded-2xl font-semibold text-[15px] flex items-center justify-center gap-2 disabled:opacity-60";
  const label = (k: Kind, l: string) => (busy === k ? t("Preparing…") : l);

  return (
    <div className="flex flex-col gap-2">
      <button type="button" onClick={() => run("story")} disabled={!!busy}
        className="tap min-h-14 w-full px-4 rounded-2xl font-bold text-white flex items-center justify-center gap-2 disabled:opacity-60 bg-[linear-gradient(110deg,#4F46E5,#9333EA_55%,#EC4899)] shadow-float">
        <span aria-hidden="true">✨</span>{label("story", t("Status image"))}
      </button>
      <p className="text-xs text-muted -mt-0.5 px-1">{t("9:16 size, ready for WhatsApp or Instagram status.")}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => run("png")} disabled={!!busy} className={`${btn} bg-surface text-brand shadow-card`}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="10" r="1.6" /><path d="M21 16l-5-5-8 9" /></svg>
          {label("png", t("Full report image"))}
        </button>
        <button type="button" onClick={() => run("pdf")} disabled={!!busy} className={`${btn} bg-surface text-brand shadow-card`}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M12 12v6M9.5 15.5 12 18l2.5-2.5" /></svg>
          {label("pdf", t("Save PDF"))}
        </button>
        {share && (
          <button type="button" onClick={() => run("share")} disabled={!!busy} aria-label={t("Share")} className={`${btn} !flex-none !min-w-12 bg-surface text-brand shadow-card`}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 15V3M7.5 7.5 12 3l4.5 4.5" /><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></svg>
          </button>
        )}
      </div>
      <p role="status" aria-live="polite" className={`text-xs min-h-4 ${msg?.ok === false ? "text-bad" : "text-muted"}`}>{msg?.text}</p>
    </div>
  );
}
