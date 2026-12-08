"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useHabits } from "@/hooks/useHabits";
import { useGoals } from "@/hooks/useGoals";
import { t } from "@/lib/t";
import { useSignOut } from "@/lib/session";
import Icon, { type IconName } from "@/components/Icon";
import { Card, PageHeader } from "@/components/ui";
import { LangSwitch } from "@/lib/i18n";
import { TextSizeSwitch, ThemeSwitch } from "@/lib/theme";

const LINKS: { href: string; icon: IconName; title: string; text: string }[] = [
  { href: "/settings", icon: "settings", title: "Reminders & account", text: "Notifications, your name, password" },
  { href: "/goals", icon: "goals", title: "Goals", text: "Yearly, monthly, weekly and daily goals" },
  { href: "/track", icon: "heart", title: "Health & growth", text: "Water, walking, sleep, reading, gratitude" },
];

export default function ProfilePage() {
  const signOut = useSignOut();
  const { habits, stats } = useHabits();
  const { goals } = useGoals();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  useEffect(() => {
    const s = createClient();
    s.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      setEmail(data.user.email ?? "");
      const { data: p } = await s.from("profiles").select("full_name").eq("id", data.user.id).maybeSingle();
      setName(p?.full_name || data.user.email?.split("@")[0] || "");
    });
  }, []);

  const best = habits.reduce((m, h) => Math.max(m, stats[h.id]?.longest ?? 0), 0);
  const goalsDone = goals.filter((g) => g.progress >= 100).length;

  const row = "bg-surface shadow-card rounded-3xl p-4 flex flex-wrap items-center justify-between gap-3";
  return (
    <>
      <PageHeader title={t("Profile")} />
      <Card className="mb-5 !p-5">
        <div className="flex items-center gap-4">
          <span className="size-16 rounded-full bg-brand text-white grid place-items-center text-2xl font-extrabold uppercase shrink-0" aria-hidden="true">{name.slice(0, 1) || "•"}</span>
          <div className="min-w-0">
            <h2 className="text-xl font-extrabold truncate">{name || t("Profile")}</h2>
            <p className="text-sm text-muted truncate">{email}</p>
          </div>
        </div>
        <dl className="grid grid-cols-3 gap-2 mt-5 text-center">
          {[[habits.length, "Habits"], [best, "Best streak"], [goalsDone, "Goals done"]].map(([n, l]) => (
            <div key={l as string} className="bg-segment rounded-2xl py-3 px-1 flex flex-col-reverse">
              <dt className="text-xs text-muted font-semibold leading-tight">{t(l as string)}</dt>
              <dd className="text-xl font-extrabold">{n}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <h2 className="text-sm font-bold text-muted uppercase tracking-wide px-1 mb-2">{t("Preferences")}</h2>
      <div className="flex flex-col gap-2.5 mb-6">
        <div className={row}><span className="font-semibold flex items-center gap-2"><Icon name="sparkle" size={18} className="text-brand" />{t("Language")}</span><LangSwitch /></div>
        <div className={row}><span className="font-semibold flex items-center gap-2"><Icon name="moon" size={18} className="text-brand" />{t("Appearance")}</span><ThemeSwitch /></div>
        <div className={row}><span className="font-semibold flex items-center gap-2"><Icon name="pen" size={18} className="text-brand" />{t("Text size")}</span><TextSizeSwitch /></div>
      </div>

      <h2 className="text-sm font-bold text-muted uppercase tracking-wide px-1 mb-2">{t("More")}</h2>
      <ul className="bg-surface shadow-card rounded-3xl overflow-hidden">
        {LINKS.map((l) => (
          <li key={l.href} className="border-b border-line last:border-b-0">
            <Link href={l.href} className="tap flex items-center gap-4 p-4 min-h-16 hover:bg-segment">
              <span className="size-11 rounded-2xl grid place-items-center shrink-0 bg-brand-soft text-brand"><Icon name={l.icon} size={22} /></span>
              <span className="flex-1 min-w-0">
                <span className="block font-semibold">{t(l.title)}</span>
                <span className="block text-sm text-muted">{t(l.text)}</span>
              </span>
              <Icon name="chevron" className="text-faint shrink-0" />
            </Link>
          </li>
        ))}
      </ul>

      <button onClick={signOut} className="tap w-full h-14 rounded-2xl bg-surface shadow-card text-bad font-bold mt-6 flex items-center justify-center gap-2">
        <Icon name="logout" size={20} />{t("Log out")}
      </button>
    </>
  );
}
