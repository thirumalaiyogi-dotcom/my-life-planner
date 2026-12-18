"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useHabits } from "@/hooks/useHabits";
import { useGoals } from "@/hooks/useGoals";
import { t } from "@/lib/t";
import { useSignOut } from "@/lib/session";
import Icon, { type IconName } from "@/components/Icon";
import { PageHeader } from "@/components/ui";
import { LangSwitch } from "@/lib/i18n";
import { TextSizeSwitch, ThemeSwitch } from "@/lib/theme";
import { setAppMode, useAppMode } from "@/lib/mode";
import { SwitchRow } from "@/components/ui";
import { RoleChips } from "@/components/RolePicker";
import { setFlag, useFlag } from "@/lib/pref";
import { usePro } from "@/lib/pro";
import { AVATARS, Avatar, setAvatar, useAvatar } from "@/components/art/Art";

const LINKS: { href: string; icon: IconName; title: string; text: string }[] = [
  { href: "/settings", icon: "settings", title: "Reminders & account", text: "Notifications, your name, password" },
  { href: "/goals", icon: "goals", title: "Goals", text: "Yearly, monthly, weekly and daily goals" },
  { href: "/track", icon: "heart", title: "Health & growth", text: "Water, walking, sleep, reading, gratitude" },
];

/** Simple mode: every other screen as a big picture card, so nothing is hidden. */
const CARDS: { href: string; emoji: string; title: string; text: string; bg: string }[] = [
  { href: "/progress", emoji: "📈", title: "Progress", text: "How your week is going", bg: "#d9c4ff" },
  { href: "/review", emoji: "🗓️", title: "Weekly review", text: "See the week, plan the next", bg: "#a5ecd7" },
  { href: "/reports", emoji: "📊", title: "Reports", text: "Save or share as image", bg: "#a8dcff" },
  { href: "/goals", emoji: "🎯", title: "Goals", text: "Big things to reach", bg: "#ffc2dd" },
  { href: "/money", emoji: "💰", title: "Money", text: "Spending and savings", bg: "#ffc93c" },
  { href: "/track", emoji: "❤️", title: "Health & growth", text: "Water, sleep, reading", bg: "#bff0a0" },
  { href: "/settings", emoji: "🔔", title: "Reminders", text: "Notifications, account", bg: "#a5ecd7" },
];

export default function ProfilePage() {
  const simple = useAppMode() === "simple";
  const plantOn = useFlag("mlp-plant", true);
  const avatar = useAvatar();
  const pro = usePro();
  const signOut = useSignOut();
  const { habits, stats } = useHabits();
  const { goals } = useGoals();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const s = createClient();
    s.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      setEmail(data.user.email ?? "");
      const { data: p } = await s.from("profiles").select("full_name").eq("id", data.user.id).maybeSingle();
      s.rpc("mlp_is_admin").then(({ data: a }) => setIsAdmin(a === true));
      setName(p?.full_name || data.user.email?.split("@")[0] || "");
    });
  }, []);

  const best = habits.reduce((m, h) => Math.max(m, stats[h.id]?.longest ?? 0), 0);
  const goalsDone = goals.filter((g) => g.progress >= 100).length;

  const tile = (bg: string) => `size-10 shrink-0 rounded-xl ring-2 ring-[#111] text-[#111] grid place-items-center`+ ` ${bg}`;
  const pref = "flex flex-wrap items-center justify-between gap-3 py-3 border-b-2 border-dashed border-line last:border-b-0";
  const arrow = <span className="size-9 shrink-0 rounded-full ring-2 ring-[color:var(--outline)] grid place-items-center" aria-hidden="true"><Icon name="chevron" size={18} stroke={2.6} /></span>;
  return (
    <>
      <PageHeader title={t("Profile")} />
      <div className="bg-surface shadow-card rounded-3xl p-4 mb-4">
        <div className="flex items-center gap-4">
          <span className="shrink-0 rounded-full ring-[3px] ring-[color:var(--outline)] bg-[#d9c4ff]"><Avatar size={84} ring={false} /></span>
          <div className="min-w-0 flex flex-col gap-1">
            <h2 className="font-display font-extrabold text-[clamp(1.4rem,6.5vw,1.9rem)] leading-tight break-words">{name || t("Profile")}</h2>
            <p className="text-sm text-muted truncate">{email}</p>
            {pro && <span className="self-start px-2.5 py-0.5 rounded-full bg-[#9be27a] text-[#111] ring-2 ring-[#111] text-xs font-black">✨ {t("Pro – lifetime")}</span>}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3" role="radiogroup" aria-label={t("Pick your avatar")}>
          <span className="text-sm font-bold">{t("Pick your avatar")}</span>
          {AVATARS.map((a) => (
            <button key={a} type="button" role="radio" aria-checked={avatar === a} aria-label={a} onClick={() => setAvatar(a)}
              className={`tap rounded-full p-0.5 ${avatar === a ? "bg-mustard ring-2 ring-[color:var(--outline)]" : "opacity-70"}`}>
              <Avatar name={a} size={38} />
            </button>
          ))}
        </div>
      </div>

      <dl className="grid grid-cols-3 gap-3 mb-6 text-center">
        {([[habits.length, "Habits", "🔁"], [best, "Best streak", "🔥"], [goalsDone, "Goals done", "🏅"]] as const).map(([n, l, e]) => (
          <div key={l} className="bg-surface shadow-card rounded-2xl py-2.5 px-1 flex flex-col-reverse items-center">
            <dt className="text-[clamp(10px,3vw,12px)] font-bold leading-tight">{t(l)}</dt>
            <dd className="font-number text-[clamp(1.2rem,6vw,1.6rem)] leading-tight"><span aria-hidden="true" className="text-[0.8em]">{e} </span>{n}</dd>
          </div>
        ))}
      </dl>

      {isAdmin && (
        <Link href="/admin" className="tap mb-4 bg-[#a8dcff] text-[#111] shadow-card rounded-3xl p-4 flex items-center gap-3">
          <span className="size-12 shrink-0 rounded-2xl bg-[#fffaf0] ring-2 ring-[#111] grid place-items-center text-2xl" aria-hidden="true">📊</span>
          <span className="flex-1 min-w-0">
            <span className="block font-display font-extrabold leading-snug">{t("Admin")}</span>
            <span className="block text-sm font-semibold leading-snug">{t("Users, payments, money in")}</span>
          </span>
          <span className="size-9 shrink-0 rounded-full bg-[#fffaf0] ring-2 ring-[#111] grid place-items-center" aria-hidden="true"><Icon name="chevron" size={18} stroke={2.6} /></span>
        </Link>
      )}

      {!pro && (
        <Link href="/unlock?from=profile" className="tap mb-6 bg-mustard text-[#111] shadow-card rounded-3xl p-4 flex items-center gap-3">
          <span className="font-number text-3xl leading-none">₹99</span>
          <span className="flex-1 min-w-0">
            <span className="block font-display font-extrabold leading-snug">{t("Unlock Pro")}</span>
            <span className="block text-sm font-semibold leading-snug">{t("Free plan: 3 habits, 3 goals")}</span>
          </span>
          <span className="size-9 shrink-0 rounded-full bg-[#fffaf0] ring-2 ring-[#111] grid place-items-center" aria-hidden="true"><Icon name="chevron" size={18} stroke={2.6} /></span>
        </Link>
      )}

      {simple && (
        <>
          <h2 className="font-display font-extrabold text-lg px-1 mb-2">{t("Everything else")}</h2>
          <ul className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3 mb-6">
            {CARDS.map((c) => (
              <li key={c.href}>
                <Link href={c.href} className="tap h-full min-h-[4.5rem] shadow-card rounded-3xl p-3 flex items-center gap-3 text-[#111]" style={{ background: c.bg }}>
                  <span className="size-12 shrink-0 rounded-2xl bg-[#fffaf0] ring-2 ring-[#111] grid place-items-center text-2xl" aria-hidden="true">{c.emoji}</span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-display font-extrabold leading-snug">{t(c.title)}</span>
                    <span className="block text-sm font-semibold leading-snug">{t(c.text)}</span>
                  </span>
                  <span className="size-9 shrink-0 rounded-full bg-[#fffaf0] ring-2 ring-[#111] grid place-items-center" aria-hidden="true"><Icon name="chevron" size={18} stroke={2.6} /></span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      <h2 className="font-display font-extrabold text-lg px-1 mb-2">{t("Preferences")}</h2>
      <div className="bg-surface shadow-card rounded-3xl px-4 py-1 mb-6">
        <div className="py-3 border-b-2 border-dashed border-line flex flex-col gap-3"><span className="font-bold flex items-center gap-3"><span className={tile("bg-[#d9c4ff]")} aria-hidden="true">🎓</span>{t("I am a…")}</span><RoleChips /></div>
        <div className={pref}><span className="font-bold flex items-center gap-3"><span className={tile("bg-[#a8dcff]")} aria-hidden="true">🌐</span>{t("Language")}</span><LangSwitch /></div>
        <div className={pref}><span className="font-bold flex items-center gap-3"><span className={tile("bg-mustard")} aria-hidden="true">🎨</span>{t("Appearance")}</span><ThemeSwitch /></div>
        <div className={pref}><span className="font-bold flex items-center gap-3"><span className={tile("bg-mustard font-number")} aria-hidden="true">Aa</span>{t("Text size")}</span><TextSizeSwitch /></div>
        <div className="py-2 border-b-2 border-dashed border-line">
          <SwitchRow on={plantOn} onChange={(v) => setFlag("mlp-plant", v)} icon="leaf"
            label={<span className="flex flex-col"><span>{t("Growing plant on Home")}</span><span className="text-xs text-muted font-normal">{t("Every ✓ waters it. Turn off for a cleaner Home.")}</span></span>} />
        </div>
        <div className="py-2">
          <SwitchRow on={!simple} onChange={(v) => setAppMode(v ? "full" : "simple")} icon="sparkle"
            label={<span className="flex flex-col"><span>{t("Full mode")}</span><span className="text-xs text-muted font-normal">{t("Show all tabs and every option. Off = simple mode.")}</span></span>} />
        </div>
      </div>

      {!simple && <h2 className="font-display font-extrabold text-lg px-1 mb-2">{t("More")}</h2>}
      {!simple && <ul className="bg-surface shadow-card rounded-3xl overflow-hidden px-2">
        {LINKS.map((l, i) => (
          <li key={l.href} className="border-b-2 border-dashed border-line last:border-b-0">
            <Link href={l.href} className="tap flex items-center gap-3 px-2 py-3 min-h-16">
              <span className={tile(["bg-mustard", "bg-[#d9c4ff]", "bg-[#ffab9f]"][i % 3])}><Icon name={l.icon} size={20} /></span>
              <span className="flex-1 min-w-0">
                <span className="block font-bold">{t(l.title)}</span>
                <span className="block text-sm text-muted">{t(l.text)}</span>
              </span>
              {arrow}
            </Link>
          </li>
        ))}
      </ul>}

      <button onClick={signOut} className="tap w-full h-14 rounded-full bg-[#ffab9f] text-[#8a1c12] shadow-card font-display font-extrabold text-lg mt-6 flex items-center justify-center gap-2">
        <Icon name="logout" size={20} stroke={2.4} />{t("Log out")}
      </button>
    </>
  );
}
