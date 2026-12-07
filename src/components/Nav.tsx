"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { t } from "@/lib/t";
import Icon, { type IconName } from "./Icon";

/** Four simple tabs. Planner, Goals, Reports and Settings live under "More". */
const items: { href: string; label: string; icon: IconName; also?: string[] }[] = [
  { href: "/", label: "Today", icon: "today" },
  { href: "/habits", label: "Habits", icon: "habits" },
  { href: "/track", label: "Track", icon: "track" },
  { href: "/more", label: "More", icon: "more", also: ["/planner", "/goals", "/reports", "/profile"] },
];

export default function Nav() {
  const path = usePathname();
  return (
    <nav aria-label={t("Main")}
      className="fixed bottom-0 inset-x-0 z-20 bg-surface border-t border-line pb-[env(safe-area-inset-bottom)]
                 md:inset-y-0 md:right-auto md:w-56 md:border-t-0 md:border-r md:pt-8 md:pb-0">
      <div className="hidden md:block px-6 pb-6">
        <p className="text-[11px] font-bold tracking-[0.15em] text-brand">2027</p>
        <p className="text-lg font-extrabold">My Life Planner</p>
      </div>
      <ul className="grid grid-cols-4 px-2 pt-2 pb-2 md:flex md:flex-col md:gap-1 md:px-3">
        {items.map((it) => {
          const match = (h: string) => (h === "/" ? path === "/" : path === h || path.startsWith(h + "/"));
          const active = match(it.href) || (it.also ?? []).some(match);
          return (
            <li key={it.href}>
              <Link href={it.href} aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center justify-center gap-1 min-h-14 text-xs rounded-2xl
                            md:flex-row md:justify-start md:gap-3 md:px-3 md:min-h-12 md:text-sm
                            ${active ? "text-brand font-bold" : "text-muted font-semibold hover:text-ink"}`}>
                <span className={`grid place-items-center h-8 w-14 rounded-full transition-colors md:w-auto md:h-auto ${active ? "bg-brand-soft md:bg-transparent" : ""}`}>
                  <Icon name={it.icon} size={24} />
                </span>
                {t(it.label)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
