"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { t } from "@/lib/t";
import { LangSwitch } from "@/lib/i18n";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup" | "reset">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read ?mode=signup once on load
    if (new URLSearchParams(window.location.search).get("mode") === "signup") setMode("signup");
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setInfo(null);
    const supabase = createClient();
    const origin = window.location.origin;
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.replace("/");
        router.refresh();
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: name }, emailRedirectTo: `${origin}/auth/callback` },
        });
        if (error) throw error;
        if (data.session) {
          router.replace("/");
          router.refresh();
        } else {
          setInfo(t("Check your email to confirm your account, then log in."));
          setMode("login");
        }
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${origin}/auth/callback?next=/profile`,
        });
        if (error) throw error;
        setInfo(t("We sent a password reset link to your email."));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Something went wrong. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  const title = t(mode === "login" ? "Welcome back" : mode === "signup" ? "Create your account" : "Reset your password");

  return (
    <main className="min-h-screen flex flex-col">
      <section className="bg-[#1e1b4b] text-white px-6 pt-14 pb-12 rounded-b-[32px]">
        <div className="mx-auto max-w-md flex flex-col gap-3">
          <LangSwitch className="self-end !bg-white/15 [&_button:not([aria-pressed=true])]:!text-white/80" />
          <span className="text-[13px] font-bold tracking-[0.15em] text-amber-300">{t("2027 – MY LIFE PLANNER")}</span>
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight">
            {t("Plan your life. Build better habits. Achieve more.")}
          </h1>
        </div>
      </section>

      <div className="mx-auto w-full max-w-md px-5 -mt-6">
        <form onSubmit={submit} className="bg-surface rounded-3xl p-6 shadow-[0_8px_24px_rgba(30,27,75,0.10)] flex flex-col gap-4">
          <h2 className="text-xl font-bold">{title}</h2>

          {mode === "signup" && (
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              {t("Your name")}
              <input required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name"
                className="h-12 rounded-xl border border-line px-4 font-normal outline-none focus:border-brand" />
            </label>
          )}
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            {t("Email")}
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email"
              className="h-12 rounded-xl border border-line px-4 font-normal outline-none focus:border-brand" />
          </label>
          {mode !== "reset" && (
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              {t("Password")}
              <input required type="password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                className="h-12 rounded-xl border border-line px-4 font-normal outline-none focus:border-brand" />
            </label>
          )}

          {error && <p role="alert" className="text-sm text-bad bg-bad-soft rounded-xl px-3 py-2">{error}</p>}
          {info && <p className="text-sm text-good bg-good-soft rounded-xl px-3 py-2">{info}</p>}

          <button disabled={busy} className="h-13 min-h-12 rounded-2xl bg-brand text-white font-extrabold text-base disabled:opacity-60">
            {t(busy ? "Please wait…" : mode === "login" ? "Log in" : mode === "signup" ? "Create account" : "Send reset link")}
          </button>

          <div className="flex flex-col items-center gap-2 text-sm">
            {mode === "login" ? (
              <>
                <button type="button" onClick={() => setMode("signup")} className="text-brand font-semibold min-h-11">
                  {t("New here? Create an account")}
                </button>
                <button type="button" onClick={() => setMode("reset")} className="text-muted min-h-11">
                  {t("Forgot password?")}
                </button>
              </>
            ) : (
              <button type="button" onClick={() => setMode("login")} className="text-brand font-semibold min-h-11">
                {t("Already have an account? Log in")}
              </button>
            )}
          </div>
        </form>
        <p className="text-center text-xs text-muted mt-5 mb-10">
          {/* Placeholder: price, GST and refund policy are still to be decided. */}
          {t("One-time ₹99 for lifetime access · Payment coming soon")}
        </p>
      </div>
    </main>
  );
}
