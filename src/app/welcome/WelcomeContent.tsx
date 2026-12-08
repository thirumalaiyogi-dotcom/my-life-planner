"use client";

import Link from "next/link";
import { locale, t } from "@/lib/t";
import { LangSwitch } from "@/lib/i18n";

const FEATURES = [
  { title: "Daily planner", text: "To-dos with priorities, a time for each task and notes for the day.", icon: <><rect x="4" y="5" width="16" height="16" rx="2" /><path d="M8 3v4M16 3v4M4 10h16" /></> },
  { title: "Habit tracker", text: "Unlimited habits, one-tap check-ins, streaks and a monthly calendar.", icon: <><circle cx="12" cy="12" r="9" /><path d="M8 12l3 3 5-6" /></> },
  { title: "Goals", text: "Yearly, monthly, weekly and daily goals with progress you can see.", icon: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></> },
  { title: "Health & fitness", text: "Water, walking, workouts, sleep, meditation and healthy food.", icon: <path d="M3 12h4l3-8 4 16 3-8h4" /> },
  { title: "Personal growth", text: "Reading, learning, skills, a gratitude journal and daily reflection.", icon: <path d="M4 19.5V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM8 7h7" /> },
  { title: "Money", text: "Daily expenses, a monthly budget, savings goals and a clear summary.", icon: <><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M3 10h18M16 15h2" /></> },
];

function Icon({ children }: { children: React.ReactNode }) {
  return (
    <span className="size-12 rounded-2xl bg-brand-soft text-brand grid place-items-center shrink-0">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
    </span>
  );
}

function PhonePreview() {
  return (
    <div aria-hidden="true" className="mx-auto w-[260px] rounded-[36px] bg-[#191a2b] p-2.5 shadow-[0_24px_60px_rgba(25,26,43,0.4)] rotate-[-2deg]">
      <div className="rounded-[28px] bg-canvas p-3.5 flex flex-col gap-2.5 text-ink">
        <p className="text-[10px] text-muted font-medium">{new Date(2027, 0, 5).toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" })}</p>
        <p className="text-[15px] font-extrabold -mt-2">{t("Good morning")}, Priya</p>
        <div className="rounded-2xl bg-brand text-white p-3 flex items-center gap-3">
          <svg width="52" height="52" viewBox="0 0 96 96"><circle cx="48" cy="48" r="40" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="11" /><circle cx="48" cy="48" r="40" fill="none" stroke="#fff" strokeWidth="11" strokeLinecap="round" strokeDasharray="180 251" transform="rotate(-90 48 48)" /><text x="48" y="56" textAnchor="middle" fontSize="24" fontWeight="800" fill="#fff">72%</text></svg>
          <p className="text-[11px] font-bold leading-snug">{t("{a} of {b} tasks done", { a: 5, b: 7 })}<br />{t("{a} of {b} habits checked", { a: 4, b: 5 })}</p>
        </div>
        {([["Drink 8 glasses of water", 21, true], ["Read 10 pages", 12, true], ["Meditate 10 minutes", 3, false]] as const).map(([n, s, d]) => (
          <div key={n} className="rounded-2xl bg-surface p-2.5 flex items-center gap-2">
            <div className="flex-1"><p className="text-[11px] font-bold">{t(n)}</p><p className="text-[9px] text-muted">{t("{n}-day streak", { n: s })}</p></div>
            <span className={`size-7 rounded-lg grid place-items-center ${d ? "bg-brand text-white" : "border-2 border-check"}`}>
              {d && <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5 9-10" /></svg>}
            </span>
          </div>
        ))}
        <div className="rounded-2xl bg-surface p-2.5">
          <div className="flex justify-between text-[10px]"><span className="font-semibold">{t("Save ₹1,00,000")}</span><span className="text-muted">38%</span></div>
          <div className="h-1.5 rounded bg-line mt-1.5"><div className="h-1.5 rounded bg-streak w-[38%]" /></div>
        </div>
      </div>
    </div>
  );
}

export default function WelcomeContent() {
  return (
    <main className="min-h-screen">
      <section className="bg-gradient-to-br from-hero-a to-hero-b text-white px-5 pt-10 pb-16 overflow-hidden rounded-b-[40px]">
        <div className="mx-auto max-w-5xl grid md:grid-cols-2 gap-10 items-center">
          <div className="flex flex-col gap-5">
            <LangSwitch className="self-start !bg-white/15 [&_button:not([aria-pressed=true])]:!text-white/80" />
            <span className="text-[13px] font-bold tracking-[0.15em] text-white/80">{t("2027 – MY LIFE PLANNER")}</span>
            <h1 className="text-4xl md:text-5xl font-extrabold leading-[1.1] tracking-tight">
              {t("Plan your life. Build better habits. Achieve more.")}
            </h1>
            <p className="text-lg text-white/85 leading-relaxed">
              {t("Your day, your habits, your goals, your health and your money, together in one simple app.")}
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link href="/login?mode=signup" className="tap h-14 px-7 rounded-2xl bg-white text-[#4b3fd9] shadow-card font-extrabold text-lg grid place-items-center">
                {t("Get started")}
              </Link>
              <Link href="/login" className="tap h-14 px-7 rounded-2xl border-2 border-white/40 font-bold grid place-items-center">
                {t("I already have an account")}
              </Link>
            </div>
            <p className="text-sm text-white/85">{t("₹99 once · lifetime access · works on phone and computer")}</p>
          </div>
          <PhonePreview />
        </div>
      </section>

      <section className="px-5 py-14">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-center">{t("Everything you need, nothing you don't")}</h2>
          <p className="text-muted text-center mt-2 mb-8">{t("Six simple trackers that work together on one Today screen.")}</p>
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {FEATURES.map((f) => (
              <li key={f.title} className="bg-surface shadow-card rounded-3xl p-5 flex gap-4">
                <Icon>{f.icon}</Icon>
                <div><h3 className="font-bold">{t(f.title)}</h3><p className="text-sm text-muted mt-1 leading-relaxed">{t(f.text)}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="px-5 pb-14">
        <div className="mx-auto max-w-5xl grid md:grid-cols-3 gap-3">
          {[
            ["Private by design", "Only you can see your data. It is protected in the database itself."],
            ["See your progress", "Streaks, weekly and monthly reports show how far you have come."],
            ["Install like an app", "Add it to your home screen. No app store needed."],
          ].map(([h, d]) => (
            <div key={h} className="rounded-3xl border border-line bg-surface p-5">
              <h3 className="font-bold">{t(h)}</h3>
              <p className="text-sm text-muted mt-1 leading-relaxed">{t(d)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="px-5 pb-16">
        <div className="mx-auto max-w-md bg-surface rounded-3xl p-7 text-center flex flex-col gap-3 shadow-card">
          <p className="text-sm font-bold text-brand tracking-wide">{t("ONE SIMPLE PRICE")}</p>
          <p className="text-5xl font-extrabold tracking-tight">₹99</p>
          <p className="text-muted">{t("One-time payment. Lifetime access. No subscription.")}</p>
          <Link href="/login?mode=signup" className="tap h-14 rounded-2xl bg-brand text-white font-extrabold text-lg grid place-items-center mt-2">
            {t("Start planning")}
          </Link>
          <p className="text-xs text-muted">{t("7-day money-back guarantee")}</p>
        </div>
      </section>

      <footer className="px-5 pb-10 text-center text-xs text-muted">
        © 2027 My Life Planner
      </footer>
    </main>
  );
}
