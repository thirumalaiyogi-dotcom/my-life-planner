"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { VAPID_PUBLIC_KEY } from "@/lib/supabase/config";
import { getLang, t } from "@/lib/t";
import { Card } from "./ui";

type Settings = { morning_on: boolean; morning_time: string; evening_on: boolean; evening_time: string };
const DEFAULTS: Settings = { morning_on: true, morning_time: "07:00", evening_on: true, evening_time: "20:30" };

type Support = "ok" | "ios-install" | "unsupported";

export function pushSupport(): Support {
  if (typeof window === "undefined") return "unsupported";
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const standalone = window.matchMedia("(display-mode: standalone)").matches;
  if (ios && !standalone) return "ios-install";
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window ? "ok" : "unsupported";
}

function keyBytes(b64: string) {
  const s = atob((b64 + "=".repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

async function currentSubscription() {
  const reg = await navigator.serviceWorker.ready;
  return reg.pushManager.getSubscription();
}

export default function Reminders() {
  const [support] = useState<Support>(pushSupport);
  const [on, setOn] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [s, setS] = useState<Settings>(DEFAULTS);

  useEffect(() => {
    if (support !== "ok") return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read browser permission once
    setBlocked(Notification.permission === "denied");
    currentSubscription().then((sub) => setOn(!!sub && Notification.permission === "granted")).catch(() => {});
    createClient().from("reminder_settings").select("morning_on,morning_time,evening_on,evening_time").maybeSingle().then(({ data }) => {
      if (data) setS({ ...data, morning_time: data.morning_time.slice(0, 5), evening_time: data.evening_time.slice(0, 5) });
    });
  }, [support]);

  async function save(next: Settings) {
    setS(next);
    await createClient().from("reminder_settings").upsert({
      ...next, tz: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata", lang: getLang(), updated_at: new Date().toISOString(),
    }, { onConflict: "user_id" });
  }

  async function enable() {
    setBusy(true);
    setMsg(null);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") { setBlocked(perm === "denied"); return; }
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription())
        ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID_PUBLIC_KEY) }));
      const j = sub.toJSON();
      const supabase = createClient();
      const { error } = await supabase.rpc("save_push_subscription", { p_endpoint: sub.endpoint, p_p256dh: j.keys!.p256dh, p_auth: j.keys!.auth });
      if (error) throw error;
      await save(s);
      setOn(true);
      await test();
    } catch {
      setMsg(t("Could not turn on reminders. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    const sub = await currentSubscription().catch(() => null);
    if (sub) {
      await createClient().from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
      await sub.unsubscribe().catch(() => {});
    }
    setOn(false);
    setMsg(null);
    setBusy(false);
  }

  async function test() {
    const { error } = await createClient().functions.invoke("send-reminders", { body: { test: true, lang: getLang() } });
    setMsg(error ? t("Could not turn on reminders. Please try again.") : t("Test sent. It should arrive in a few seconds."));
  }

  const row = (label: string, onKey: "morning_on" | "evening_on", timeKey: "morning_time" | "evening_time") => (
    <div className="flex items-center gap-3 min-h-12">
      <label className="flex-1 flex items-center gap-3 font-semibold text-sm">
        <input type="checkbox" checked={s[onKey]} onChange={(e) => save({ ...s, [onKey]: e.target.checked })} className="size-5 accent-brand" />
        {t(label)}
      </label>
      <input type="time" value={s[timeKey]} disabled={!s[onKey]} aria-label={t(label)}
        onChange={(e) => e.target.value && save({ ...s, [timeKey]: e.target.value })}
        className="h-12 rounded-xl px-2 disabled:opacity-40" />
    </div>
  );

  return (
    <Card className="mb-4 flex flex-col gap-3">
      <div id="reminders" className="scroll-mt-6">
        <h2 className="card-title">{t("Reminders")}</h2>
        <p className="text-sm text-muted mt-0.5">{t("Get a gentle nudge to plan your day and finish your habits.")}</p>
      </div>
      {support === "ios-install" ? (
        <p className="text-sm bg-warn-soft text-ink ring-2 ring-[color:var(--outline)] rounded-xl p-3">{t("On iPhone, first add this app to your Home Screen (Share → Add to Home Screen), then open it from there to turn on reminders.")}</p>
      ) : support === "unsupported" ? (
        <p className="text-sm text-muted">{t("This browser does not support reminders. Try Chrome on Android or a computer.")}</p>
      ) : blocked ? (
        <p className="text-sm text-bad">{t("Notifications are blocked. Allow them for this site in your browser settings, then try again.")}</p>
      ) : !on ? (
        <button onClick={enable} disabled={busy} className="tap h-12 rounded-full bg-brand font-bold disabled:opacity-60">
          {busy ? t("Please wait…") : t("Turn on reminders")}
        </button>
      ) : (
        <>
          <p className="text-sm text-good font-semibold">✓ {t("Reminders are on for this device.")}</p>
          {row("Morning: plan your day", "morning_on", "morning_time")}
          {row("Evening: habit check-in", "evening_on", "evening_time")}
          <div className="flex gap-2">
            <button onClick={test} className="tap h-12 px-4 rounded-full bg-field ring-2 ring-[color:var(--outline)] font-bold text-sm">{t("Send a test")}</button>
            <button onClick={disable} disabled={busy} className="h-12 px-3 ml-auto text-sm text-bad font-semibold">{t("Turn off on this device")}</button>
          </div>
        </>
      )}
      {msg && <p className="text-sm text-muted" aria-live="polite">{msg}</p>}
    </Card>
  );
}

const NUDGE_KEY = "mlp-remind-dismissed";

/** Small card on Today that invites the user to turn on reminders (once, until dismissed). */
export function ReminderNudge() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    let dismissed = false;
    try { dismissed = localStorage.getItem(NUDGE_KEY) === "1"; } catch {}
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only check on mount
    setShow(!dismissed && pushSupport() === "ok" && Notification.permission === "default");
  }, []);
  if (!show) return null;
  function dismiss() {
    try { localStorage.setItem(NUDGE_KEY, "1"); } catch {}
    setShow(false);
  }
  return (
    <div className="fade-up mt-3.5 bg-surface shadow-card rounded-3xl p-4 flex items-center gap-3">
      <span className="size-12 rounded-2xl bg-mustard text-[#111] ring-2 ring-[#111] grid place-items-center shrink-0" aria-hidden="true">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
      </span>
      <div className="flex-1 min-w-0">
        <p className="font-bold text-sm">{t("Never miss a day")}</p>
        <p className="text-xs text-muted">{t("Get a reminder each morning and evening.")}</p>
      </div>
      <div className="flex flex-col items-end gap-1">
        <a href="/settings#reminders" className="tap h-12 px-4 rounded-full bg-brand text-sm font-bold grid place-items-center">{t("Turn on")}</a>
        <button onClick={dismiss} className="text-xs font-semibold text-muted min-h-12 px-2">{t("Not now")}</button>
      </div>
    </div>
  );
}
