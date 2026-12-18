"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { t } from "@/lib/t";
import { LangSwitch } from "@/lib/i18n";
import { AppBadge, DotGrid, SkyHalf, Sparks, TomatoBar } from "@/components/art/Doodles";
import { Art } from "@/components/art/Art";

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
          redirectTo: `${origin}/auth/callback?next=/settings`,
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

  async function google() {
    setError(null);
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) setError(t("Google sign-in is not available yet. Please use email for now."));
  }

  const title = t(mode === "login" ? "Welcome back" : mode === "signup" ? "Create your account" : "Reset your password");

  return (
    <main className="min-h-screen flex flex-col relative overflow-hidden">
      {/* Flat shapes in the corners, never behind text. */}
      <TomatoBar className="absolute top-8 right-[34%] w-16 rotate-[-35deg]" />
      <DotGrid className="absolute top-8 right-5 w-11 text-ink" color="var(--ink)" />
      <SkyHalf className="absolute bottom-24 -left-1 w-16 rotate-[20deg]" />
      <DotGrid className="absolute bottom-10 right-4 w-10" color="var(--ink)" />

      <div className="mx-auto w-full max-w-md px-5 pt-8 relative">
        <AppBadge size={78} />
        <div className="mt-4 relative z-10">
          <h1 className="text-[2.3rem] leading-none font-bold flex items-center gap-2">{t("Hello!")} <span aria-hidden="true">👋</span></h1>
          <p className="mt-2 max-w-[58%] text-[1.05rem] min-[380px]:text-lg font-semibold leading-snug">{t(mode === "signup" ? "Start planning your best year." : "Log in to keep your streak going.")}</p>
        </div>
        <Art name="arun-peek" width={210} priority className="absolute right-1 -bottom-[22px] w-[42%] max-w-[200px] h-auto z-20" />
        <Sparks className="absolute right-[44%] top-24 w-6 hidden min-[380px]:block" />
      </div>

      <div className="mx-auto w-full max-w-md px-4 relative z-10">
        <form onSubmit={submit} className="dialog-in bg-surface rounded-[28px] p-5 min-[380px]:p-6 shadow-float flex flex-col gap-4">
          {mode === "reset" ? <h2 className="text-xl font-bold">{title}</h2> : (
            <div role="tablist" aria-label={title} className="grid grid-cols-2 gap-1 bg-surface shadow-card rounded-full p-1">
              {(["login", "signup"] as const).map((m) => (
                <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setError(null); setInfo(null); }}
                  className={`tap min-h-11 rounded-full text-sm font-display ${mode === m ? "bg-mustard text-[#111] font-bold ring-2 ring-[#111]" : "text-ink font-semibold"}`}>
                  {t(m === "login" ? "Log in" : "Sign up")}
                </button>
              ))}
            </div>
          )}

          {mode !== "reset" && (
            <>
              <button type="button" onClick={google}
                className="tap h-13 rounded-full bg-[var(--field)] shadow-card font-bold flex items-center justify-center gap-3">
                <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
                {t("Continue with Google")}
              </button>
              <div className="flex items-center gap-3 text-sm font-semibold"><span className="h-0.5 flex-1 bg-ink" />{t("or use email")}<span className="h-0.5 flex-1 bg-ink" /></div>
            </>
          )}

          {mode === "signup" && (
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              {t("Your name")}
              <input required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name"
                className="h-13 rounded-2xl px-4 font-medium outline-none focus:ring-4 focus:ring-mustard" />
            </label>
          )}
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            {t("Email")}
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email"
              className="h-13 rounded-2xl px-4 font-medium outline-none focus:ring-4 focus:ring-mustard" />
          </label>
          {mode !== "reset" && (
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              {t("Password")}
              <input required type="password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                className="h-13 rounded-2xl px-4 font-medium outline-none focus:ring-4 focus:ring-mustard" />
            </label>
          )}

          {error && <p role="alert" className="text-sm font-semibold text-bad bg-bad-soft rounded-xl px-3 py-2 ring-2 ring-bad">{error}</p>}
          {info && <p className="text-sm text-good bg-good-soft rounded-xl px-3 py-2">{info}</p>}

          <button disabled={busy} className="tap h-14 rounded-full bg-brand font-bold font-display text-lg disabled:opacity-60">
            {t(busy ? "Please wait…" : mode === "login" ? "Log in" : mode === "signup" ? "Create account" : "Send reset link")}
          </button>

          <div className="flex flex-col items-center gap-2 text-sm">
            {mode === "login" ? (
              <>
                <button type="button" onClick={() => setMode("reset")} className="font-semibold underline underline-offset-4 decoration-2 min-h-12">
                  {t("Forgot password?")}
                </button>
              </>
            ) : (
              <button type="button" onClick={() => setMode("login")} className="font-semibold underline underline-offset-4 decoration-2 min-h-12">
                {t("Already have an account? Log in")}
              </button>
            )}
          </div>
        </form>
        <div className="flex justify-center mt-6"><LangSwitch /></div>
        <p className="text-center text-xs font-semibold text-muted mt-4 mb-10">
          {/* Placeholder: price, GST and refund policy are still to be decided. */}
          {t("One-time ₹99 for lifetime access · Payment coming soon")}
        </p>
        <p className="text-center text-xs font-semibold text-muted -mt-6 mb-10">
          <a href="/legal/privacy" className="underline underline-offset-4">Privacy Policy</a>
          {" · "}
          <a href="/legal/terms" className="underline underline-offset-4">Terms of Service</a>
        </p>
      </div>
    </main>
  );
}
