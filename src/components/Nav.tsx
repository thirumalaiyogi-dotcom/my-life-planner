"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { t } from "@/lib/t";

const items = [
  { href: "/", label: "Today", icon: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /> },
  { href: "/planner", label: "Planner", icon: <><rect x="4" y="5" width="16" height="16" rx="2" /><path d="M8 3v4M16 3v4M4 10h16" /></> },
  { href: "/habits", label: "Habits", icon: <><circle cx="12" cy="12" r="9" /><path d="M8 12l3 3 5-6" /></> },
  { href: "/goals", label: "Goals", icon: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></> },
  { href: "/track", label: "Track", icon: <path d="M3 12h4l3-8 4 16 3-8h4" /> },
  { href: "/reports", label: "Reports", icon: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /> },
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
      <ul className="grid grid-cols-6 px-1 pt-2 pb-3 md:flex md:flex-col md:gap-1 md:px-3">
        {items.map((it) => {
          const active = it.href === "/" ? path === "/" : path.startsWith(it.href);
          return (
            <li key={it.href}>
              <Link href={it.href} aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center justify-center gap-1 min-h-12 text-[11px] rounded-xl
                            md:flex-row md:justify-start md:gap-3 md:px-3 md:text-sm
                            ${active ? "text-brand font-bold md:bg-brand-soft" : "text-muted font-semibold hover:text-ink"}`}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                  strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{it.icon}</svg>
                {t(it.label)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
