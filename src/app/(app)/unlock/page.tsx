"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { PageHeader } from "@/components/ui";
import { Art } from "@/components/art/Art";
import { markPro, usePro } from "@/lib/pro";
import { haptic } from "@/lib/haptic";
import { t } from "@/lib/t";

const FEATURES: [string, string][] = [
  ["♾️", "Unlimited habits & goals"],
  ["💰", "Money manager + PDF export"],
  ["📊", "Reports & status cards"],
  ["🏆", "All badges & grades"],
  ["🚀", "Future updates"],
];
const TABLE: [string, string][] = [
  ["Habits", "3"],
  ["Goals", "3"],
  ["Plan & tasks", "✓"],
  ["Money manager + PDF", "–"],
  ["Reports & status cards", "–"],
  ["Badges & grades", "–"],
];
const CONFETTI = ["#ff8a7a", "#9be27a", "#7cc8ff", "#d9c4ff", "#ff8ac6", "#a5ecd7"];

type RzpResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RzpOptions = Record<string, unknown> & { handler: (r: RzpResponse) => void };
declare global { interface Window { Razorpay?: new (o: RzpOptions) => { open: () => void; on: (e: string, f: (x: { error?: { description?: string } }) => void) => void } } }

function loadCheckout() {
  return new Promise<boolean>((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

/** ₹99 one-time unlock: price tag, what you get, Free vs Pro, then Razorpay checkout (UPI first). */
export default function UnlockPage() {
  const pro = usePro();
  const router = useRouter();
  const [from] = useState(() => (typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("from")));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);
  const back = from === "money" ? "/money" : from === "reports" ? "/reports" : from === "badges" ? "/track" : from === "goals" ? "/goals" : from === "habits" ? "/habits" : "/profile";

  useEffect(() => { if (done) haptic("success"); }, [done]);

  async function pay() {
    setErr(""); setBusy(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.functions.invoke("pay", { body: { action: "order" } });
      if (error || !data) throw new Error(t("Payment is not ready yet. Please try again later."));
      if (data.unlocked) { markPro(); setDone(true); return; }
      if (!(await loadCheckout()) || !window.Razorpay) throw new Error(t("Could not open payment. Check your internet."));
      const rzp = new window.Razorpay({
        key: data.key_id, order_id: data.order_id, amount: data.amount, currency: data.currency,
        name: "My Life Planner", description: t("Pro – lifetime"),
        prefill: { email: data.email ?? "" },
        theme: { color: "#FFC93C" },
        config: { display: { preferences: { show_default_blocks: true } } },
        modal: { ondismiss: () => setBusy(false) },
        handler: async (r: RzpResponse) => {
          const v = await supabase.functions.invoke("pay", { body: { action: "verify", order_id: r.razorpay_order_id, payment_id: r.razorpay_payment_id, signature: r.razorpay_signature } });
          setBusy(false);
          if (v.error || !v.data?.unlocked) { setErr(t("Payment received but not confirmed yet. It will unlock in a few minutes.")); return; }
          markPro(); setDone(true);
        },
      });
      rzp.on("payment.failed", (x) => { setBusy(false); setErr(x.error?.description || t("Payment failed. No money was taken.")); });
      rzp.open();
    } catch (e) {
      setBusy(false);
      setErr(e instanceof Error ? e.message : String(e));
    }
  }

  if (done) return <Unlocked onGo={() => router.replace(back)} />;

  return (
    <>
      <PageHeader title={t("Unlock Pro")} back={back} />

      <div className="relative -rotate-2 mx-1 mb-1 rounded-[1.4rem] bg-mustard text-[#111] ring-[3px] ring-[#111] shadow-[5px_5px_0_#111] pl-9 pr-4 py-3 flex items-center gap-3">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 rounded-full bg-[#fffaf0] ring-[3px] ring-[#111]" aria-hidden="true" />
        <span className="font-number text-[clamp(3rem,16vw,4.2rem)] leading-none">₹99</span>
        <span className="font-display font-extrabold leading-tight text-[clamp(0.95rem,4.4vw,1.2rem)]">
          <span className="block whitespace-nowrap text-[0.85em]">ஒரு முறை மட்டும்</span>
          <span className="block">one time only</span>
        </span>
      </div>
      <p className="rotate-1 mx-3 -mt-0.5 mb-5 rounded-2xl bg-[#fffaf0] text-[#111] ring-[3px] ring-[#111] px-4 py-2.5 font-display font-extrabold text-center">
        {t("No monthly fees. Yours for life.")}
      </p>

      {pro ? (
        <div className="bg-surface shadow-card rounded-3xl p-5 flex flex-col items-center text-center gap-3">
          <Art name="priya-cheer" width={180} className="h-auto w-40" />
          <span className="px-3 py-1 rounded-full bg-[#9be27a] text-[#111] ring-2 ring-[#111] text-sm font-black">✓ {t("Pro – lifetime")}</span>
          <p className="text-[15px]">{t("You already have everything. Thank you!")}</p>
          <Link href={back} className="tap h-14 w-full rounded-full bg-brand font-display font-extrabold text-lg grid place-items-center">{t("Start using Pro")}</Link>
        </div>
      ) : (
        <div className="bg-surface shadow-card rounded-3xl p-3 flex flex-col gap-2.5">
          <ul className="flex flex-col gap-2">
            {FEATURES.map(([e, l]) => (
              <li key={l} className="flex items-center gap-3 rounded-2xl ring-2 ring-[color:var(--outline)] p-2 pr-3">
                <span className="size-10 shrink-0 rounded-xl bg-[#9be27a] ring-2 ring-[#111] grid place-items-center text-xl" aria-hidden="true">{e}</span>
                <span className="font-semibold leading-snug">{t(l)}</span>
              </li>
            ))}
          </ul>

          <table className="w-full text-sm rounded-2xl overflow-hidden ring-2 ring-[color:var(--outline)] border-collapse mt-1">
            <thead className="bg-mustard text-[#111]">
              <tr><th className="text-left p-2 font-display">{t("Feature")}</th><th className="p-2 w-14 font-display">{t("Free")}</th><th className="p-2 w-14 font-display">Pro</th></tr>
            </thead>
            <tbody>
              {TABLE.map(([f, free]) => (
                <tr key={f} className="border-t-2 border-dashed border-line">
                  <td className="p-2">{t(f)}</td>
                  <td className="p-2 text-center font-bold">{free}</td>
                  <td className="p-2 text-center"><span className="inline-grid place-items-center size-6 rounded-full bg-[#9be27a] text-[#111] ring-2 ring-[#111] text-xs font-black" aria-label="yes">✓</span></td>
                </tr>
              ))}
            </tbody>
          </table>

          {err && <p role="alert" className="rounded-2xl bg-bad-soft ring-2 ring-[#111] p-3 text-sm font-semibold">{err}</p>}

          <button type="button" onClick={pay} disabled={busy}
            className="tap mt-1 h-14 w-full rounded-full bg-brand ring-[3px] ring-[#111] shadow-[4px_4px_0_#111] font-display font-extrabold text-lg flex items-center justify-center gap-2 disabled:opacity-60">
            {busy ? t("Opening payment…") : <>{t("Pay ₹99 with UPI")} <span aria-hidden="true">›</span></>}
          </button>
          <p className="text-center text-sm font-bold">UPI · GPay · PhonePe · Paytm · {t("Cards")}</p>
          <p className="text-center text-xs text-muted">🛡️ {t("Secure payment by Razorpay · Instant unlock")}</p>
        </div>
      )}
    </>
  );
}

function Unlocked({ onGo }: { onGo: () => void }) {
  const [pieces] = useState(() => Array.from({ length: 18 }, (_, i) => ({
    left: (i * 53) % 100, top: (i * 37) % 90, rot: (i * 47) % 360, color: CONFETTI[i % CONFETTI.length],
  })));
  return (
    <div className="relative min-h-[80vh] flex flex-col items-center justify-center gap-5 text-center overflow-hidden" aria-live="polite">
      {pieces.map((p, i) => (
        <span key={i} aria-hidden="true" className="absolute w-0 h-0 border-l-[10px] border-r-[10px] border-b-[18px] border-l-transparent border-r-transparent"
          style={{ left: `${p.left}%`, top: `${p.top}%`, borderBottomColor: p.color, transform: `rotate(${p.rot}deg)` }} />
      ))}
      <div className="dialog-in -rotate-6 rounded-2xl bg-[#fffaf0] ring-[4px] ring-[#1f8a3b] outline outline-2 outline-offset-4 outline-[#1f8a3b] px-6 py-2">
        <span className="font-number text-[clamp(2.2rem,11vw,3.2rem)] text-[#1f8a3b] tracking-wide">UNLOCKED ✓</span>
      </div>
      <Art name="priya-cheer" width={300} className="relative h-auto w-64" priority />
      <p className="relative font-display font-extrabold text-lg">{t("Thank you! Everything is open now.")}</p>
      <button type="button" onClick={onGo} className="relative tap h-14 px-10 rounded-full bg-[#fffaf0] text-[#111] ring-[3px] ring-[#111] shadow-[4px_4px_0_#111] font-display font-extrabold text-xl">
        {t("Start using Pro")} ⭐
      </button>
    </div>
  );
}
