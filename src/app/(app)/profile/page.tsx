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
import { setAppMode, useAppMode } from "@/lib/mode";
import { SwitchRow } from "@/components/ui";
import { RoleChips } from "@/components/RolePicker";
import { setFlag, useFlag } from "@/lib/pref";
import { AVATARS, Avatar, setAvatar, useAvatar } from "@/components/art/Art";

const LINKS: { href: string; icon: IconName; title: string; text: string }[] = [
  { href: "/settings", icon: "settings", title: "Reminders & account", text: "Notifications, your name, password" },
  { href: "/goals", icon: "goals", title: "Goals", text: "Yearly, monthly, weekly and daily goals" },
  { href: "/track", icon: "heart", title: "Health & growth", text: "Water, walking, sleep, reading, gratitude" },
];

/** Simple mode: every other screen as a big picture card, so nothing is hidden. */
const CARDS: { href: string; emoji: string; title: string; text: string; bg: string }[] = [
  { href: "/progress", emoji: "📈", title: "Progress", text: "How your week is going", bg: "var(--hc-violet)" },
  { href: "/review", emoji: "🗓️", title: "Weekly review", text: "See the week, plan the next", bg: "var(--hc-teal)" },
  { href: "/reports", emoji: "📊", title: "Reports", text: "Save or share as image", bg: "var(--hc-blue)" },
  { href: "/goals", emoji: "🎯", title: "Goals", text: "Big things to reach", bg: "var(--hc-pink)" },
  { href: "/money", emoji: "💰", title: "Money", text: "Spending and savings", bg: "var(--hc-amber)" },
  { href: "/track", emoji: "❤️", title: "Health & growth", text: "Water, sleep, reading", bg: "var(--hc-green)" },
  { href: "/settings", emoji: "🔔", title: "Reminders", text: "Notifications, account", bg: "var(--hc-teal)" },
];

export default function ProfilePage() {
  const simple = useAppMode() === "simple";
  const plantOn = useFlag("mlp-plant", true);
  const avatar = useAvatar();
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
          <Avatar size={64} className="shrink-0" />
          <div className="min-w-0">
            <h2 className="text-xl font-extrabold truncate">{name || t("Profile")}</h2>
            <p className="text-sm text-muted truncate">{email}</p>
          </div>
        </div>
        <div className="mt-4 flex items-center gap-3" role="radiogroup" aria-label={t("Pick your avatar")}>
          <span className="text-sm font-semibold text-muted">{t("Pick your avatar")}</span>
          {AVATARS.map((a) => (
            <button key={a} type="button" role="radio" aria-checked={avatar === a} aria-label={a} onClick={() => setAvatar(a)}
              className={`tap rounded-full p-0.5 ${avatar === a ? "bg-mustard ring-2 ring-[color:var(--outline)]" : "opacity-70"}`}>
              <Avatar name={a} size={38} />
            </button>
          ))}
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

      {simple && (
        <>
          <h2 className="text-sm font-bold text-muted uppercase tracking-wide px-1 mb-2">{t("Everything else")}</h2>
          <ul className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3 mb-6">
            {CARDS.map((c) => (
              <li key={c.href}>
                <Link href={c.href} className="tap h-full min-h-20 bg-surface shadow-card rounded-3xl p-4 flex items-center gap-4 hover:bg-segment">
                  <span className="size-12 shrink-0 rounded-2xl grid place-items-center text-2xl" style={{ background: c.bg }} aria-hidden="true">{c.emoji}</span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-bold leading-snug">{t(c.title)}</span>
                    <span className="block text-sm text-muted leading-snug">{t(c.text)}</span>
                  </span>
                  <Icon name="chevron" className="text-faint shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      <h2 className="text-sm font-bold text-muted uppercase tracking-wide px-1 mb-2">{t("Preferences")}</h2>
      <div className="flex flex-col gap-2.5 mb-6">
        <div className="bg-surface shadow-card rounded-3xl p-4 flex flex-col gap-3"><span className="font-semibold flex items-center gap-2"><Icon name="user" size={18} className="text-brand" />{t("I am a…")}</span><RoleChips /></div>
        <div className={row}><span className="font-semibold flex items-center gap-2"><Icon name="sparkle" size={18} className="text-brand" />{t("Language")}</span><LangSwitch /></div>
        <div className={row}><span className="font-semibold flex items-center gap-2"><Icon name="moon" size={18} className="text-brand" />{t("Appearance")}</span><ThemeSwitch /></div>
        <div className={row}><span className="font-semibold flex items-center gap-2"><Icon name="pen" size={18} className="text-brand" />{t("Text size")}</span><TextSizeSwitch /></div>
        <div className="bg-surface shadow-card rounded-3xl p-2">
          <SwitchRow on={plantOn} onChange={(v) => setFlag("mlp-plant", v)} icon="leaf"
            label={<span className="flex flex-col"><span>{t("Growing plant on Home")}</span><span className="text-xs text-muted font-normal">{t("Every ✓ waters it. Turn off for a cleaner Home.")}</span></span>} />
          <div className="h-2" />
          <SwitchRow on={!simple} onChange={(v) => setAppMode(v ? "full" : "simple")} icon="sparkle"
            label={<span className="flex flex-col"><span>{t("Full mode")}</span><span className="text-xs text-muted font-normal">{t("Show all tabs and every option. Off = simple mode.")}</span></span>} />
        </div>
      </div>

      {!simple && <h2 className="text-sm font-bold text-muted uppercase tracking-wide px-1 mb-2">{t("More")}</h2>}
      {!simple && <ul className="bg-surface shadow-card rounded-3xl overflow-hidden">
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
      </ul>}

      <button onClick={signOut} className="tap w-full h-14 rounded-2xl bg-surface shadow-card text-bad font-bold mt-6 flex items-center justify-center gap-2">
        <Icon name="logout" size={20} />{t("Log out")}
      </button>
    </>
  );
}
