"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Card, PageHeader } from "@/components/ui";
import { t } from "@/lib/t";
import { LangSwitch } from "@/lib/i18n";
import Reminders from "@/components/Reminders";
import { ThemeSwitch } from "@/lib/theme";

export default function ProfilePage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [saved, setSaved] = useState(false);
  const [password, setPassword] = useState("");
  const [pwMsg, setPwMsg] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      setEmail(data.user.email ?? "");
      const { data: p } = await supabase.from("profiles").select("full_name").eq("id", data.user.id).maybeSingle();
      setName(p?.full_name ?? "");
    });
  }, []);

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user) return;
    await supabase.from("profiles").update({ full_name: name.trim() }).eq("id", data.user.id);
    setSaved(true);
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await createClient().auth.updateUser({ password });
    setPwMsg(error ? error.message : t("Password updated."));
    setPassword("");
  }

  async function signOut() {
    await createClient().auth.signOut();
    // Remove this account's saved offline copy from the device.
    navigator.serviceWorker?.controller?.postMessage("clear-data");
    router.replace("/login");
    router.refresh();
  }

  return (
    <>
      <PageHeader title={t("Profile")} />
      <Card className="mb-4 flex items-center justify-between gap-3">
        <span className="font-semibold">{t("Language")}</span>
        <LangSwitch />
      </Card>
      <Card className="mb-4 flex items-center justify-between gap-3">
        <span className="font-semibold">{t("Appearance")}</span>
        <ThemeSwitch />
      </Card>
      <Reminders />
      <Card className="mb-4">
        <form onSubmit={saveName} className="flex flex-col gap-3">
          <p className="text-sm text-muted">{t("Signed in as")} <span className="font-semibold text-ink">{email}</span></p>
          <label className="flex flex-col gap-1 text-sm font-semibold">{t("Your name")}
            <input value={name} onChange={(e) => { setName(e.target.value); setSaved(false); }} maxLength={80}
              className="h-11 rounded-xl border border-line px-3 font-normal" />
          </label>
          <button className="h-11 rounded-xl bg-brand text-white font-bold">{t(saved ? "Saved ✓" : "Save")}</button>
        </form>
      </Card>
      <Card className="mb-4">
        <form onSubmit={changePassword} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm font-semibold">{t("New password")}
            <input type="password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password" className="h-11 rounded-xl border border-line px-3 font-normal" />
          </label>
          {pwMsg && <p className="text-sm text-muted">{pwMsg}</p>}
          <button className="h-11 rounded-xl border border-line font-bold">{t("Change password")}</button>
        </form>
      </Card>
      <Card className="mb-4 flex flex-col gap-2">
        <Link href="/reports" className="min-h-11 flex items-center font-semibold text-brand">{t("Reports")}</Link>
      </Card>
      <button onClick={signOut} className="w-full h-12 rounded-2xl bg-surface text-bad font-bold">{t("Log out")}</button>
    </>
  );
}
