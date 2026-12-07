"use client";

import Link from "next/link";
import { t } from "@/lib/t";
import { PageHeader } from "@/components/ui";
import Icon, { type IconName } from "@/components/Icon";

const LINKS: { href: string; icon: IconName; title: string; text: string; tint: string }[] = [
  { href: "/goals", icon: "goals", title: "Goals", text: "Yearly, monthly, weekly and daily goals", tint: "bg-warn-soft text-streak" },
  { href: "/planner", icon: "planner", title: "Planner", text: "Plan other days and write notes", tint: "bg-brand-soft text-brand" },
  { href: "/reports", icon: "reports", title: "Reports", text: "See your week and month at a glance", tint: "bg-good-soft text-good" },
  { href: "/profile", icon: "settings", title: "Settings", text: "Language, dark mode, reminders, account", tint: "bg-segment text-muted" },
];

export default function MorePage() {
  return (
    <>
      <PageHeader title={t("More")} />
      <ul className="flex flex-col gap-2.5">
        {LINKS.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="bg-surface rounded-3xl p-4 flex items-center gap-4 min-h-20 active:scale-[0.99] transition-transform">
              <span className={`size-12 rounded-2xl grid place-items-center shrink-0 ${l.tint}`}><Icon name={l.icon} size={24} /></span>
              <span className="flex-1 min-w-0">
                <span className="block font-bold text-[17px]">{t(l.title)}</span>
                <span className="block text-sm text-muted">{t(l.text)}</span>
              </span>
              <Icon name="chevron" className="text-faint" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
