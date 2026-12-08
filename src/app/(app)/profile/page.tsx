"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useHabits } from "@/hooks/useHabits";
import { useGoals } from "@/hooks/useGoals";
import { t } from "@/lib/t";
import { useSignOut } from "@/lib/session";
import Icon, { type IconName } from "@/components/Icon";

const LINKS: { href: string; icon: IconName; title: string; text: string; tint: string }[] = [
  { href: "/track", icon: "heart", title: "Health & growth", text: "Water, walking, sleep, reading, gratitude", tint: "bg-bad-soft text-bad" },
  { href: "/goals", icon: "goals", title: "Goals", text: "Yearly, monthly, weekly and daily goals", tint: "bg-warn-soft text-streak" },
  { href: "/reports", icon: "reports", title: "Reports", text: "See your week and month at a glance", tint: "bg-good-soft text-good" },
  { href: "/settings", icon: "settings", title: "Settings", text: "Language, dark mode, reminders, account", tint: "bg-brand-soft text-brand" },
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

  return (
    <>
      <section className="rounded-[28px] p-5 text-white bg-gradient-to-br from-hero-a to-hero-b shadow-card mb-4">
        <div className="flex items-center gap-4">
          <span className="size-16 rounded-full bg-white/20 grid place-items-center text-2xl font-extrabold uppercase shrink-0">{name.slice(0, 1) || "•"}</span>
          <div className="min-w-0">
            <h1 className="text-xl font-extrabold truncate">{name || t("Profile")}</h1>
            <p className="text-sm text-white/80 truncate">{email}</p>
          </div>
        </div>
        <dl className="grid grid-cols-3 gap-2 mt-5 text-center">
          {[[habits.length, "Habits"], [best, "Best streak"], [goalsDone, "Goals done"]].map(([n, l]) => (
            <div key={l as string} className="bg-white/15 rounded-2xl py-2.5 px-1">
              <dt className="sr-only">{t(l as string)}</dt>
              <dd className="text-xl font-extrabold">{n}</dd>
              <dd className="text-[0.7rem] text-white/85 font-semibold leading-tight">{t(l as string)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <ul className="grid sm:grid-cols-2 gap-2.5">
        {LINKS.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="tap bg-surface shadow-card rounded-3xl p-4 flex items-center gap-4 min-h-20 h-full">
              <span className={`size-12 rounded-2xl grid place-items-center shrink-0 ${l.tint}`}><Icon name={l.icon} size={24} /></span>
              <span className="flex-1 min-w-0">
                <span className="block font-bold">{t(l.title)}</span>
                <span className="block text-sm text-muted">{t(l.text)}</span>
              </span>
              <Icon name="chevron" className="text-faint shrink-0" />
            </Link>
          </li>
        ))}
      </ul>

      <button onClick={signOut} className="tap w-full h-12 rounded-2xl bg-surface shadow-card text-bad font-bold mt-4 flex items-center justify-center gap-2">
        <Icon name="logout" size={20} />{t("Log out")}
      </button>
    </>
  );
}
