"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { t } from "@/lib/t";
import { useAppMode } from "@/lib/mode";

/** Short tab labels (Tamil words are long); falls back to the normal word in English. */
const tn = (label: string) => { const v = t(`nav:${label}`); return v.startsWith("nav:") ? t(label) : v; };
import Icon, { type IconName } from "./Icon";

type Item = { href: string; label: string; icon: IconName; also?: string[] };

/** Five main tabs. Every other screen lives inside one of them. */
const MAIN: Item[] = [
  { href: "/", label: "Home", icon: "today" },
  { href: "/planner", label: "Plan", icon: "planner" },
  { href: "/habits", label: "Habits", icon: "habits", also: ["/track"] },
  { href: "/progress", label: "Progress", icon: "reports", also: ["/goals", "/money", "/reports", "/review"] },
  { href: "/profile", label: "Profile", icon: "user", also: ["/settings", "/more"] },
];
/** Simple mode: 4 tabs. Progress, money, health, goals and reports open from Profile ("Me"). */
const SIMPLE: Item[] = [
  { href: "/", label: "Home", icon: "today" },
  { href: "/habits", label: "Habits", icon: "habits", also: ["/track"] },
  { href: "/planner", label: "Plan", icon: "planner" },
  { href: "/profile", label: "Profile", icon: "user", also: ["/settings", "/more", "/progress", "/goals", "/money", "/reports", "/review"] },
];
/** Desktop sidebar also lists the screens inside the tabs. */
const SECONDARY: Item[] = [
  { href: "/track", label: "Health", icon: "heart" },
  { href: "/goals", label: "Goals", icon: "goals" },
  { href: "/money", label: "Money", icon: "wallet" },
  { href: "/reports", label: "Reports", icon: "trend" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

function useActive() {
  const path = usePathname();
  const match = (h: string) => (h === "/" ? path === "/" : path === h || path.startsWith(h + "/"));
  return (it: Item, wide: boolean) => match(it.href) || (!wide && (it.also ?? []).some(match));
}

export default function Nav() {
  const isActive = useActive();
  const simple = useAppMode() === "simple";
  const tabs = simple ? SIMPLE : MAIN;
  const sidebar = simple ? [SIMPLE] : [MAIN, SECONDARY];
  return (
    <>
      {/* Phone and tablet: bottom bar */}
      <nav aria-label={t("Main")}
        className="tabbar md:hidden fixed bottom-0 inset-x-0 z-20 bg-surface/90 backdrop-blur-xl border-t border-line pb-[env(safe-area-inset-bottom)]">
        <ul className={`grid ${simple ? "grid-cols-4" : "grid-cols-5"} px-1 pt-1.5 pb-1.5 max-w-xl mx-auto`}>
          {tabs.map((it) => {
            const active = isActive(it, false);
            return (
              <li key={it.href}>
                <Link href={it.href} aria-current={active ? "page" : undefined}
                  className={`tap flex flex-col items-center justify-center gap-0.5 min-h-14 rounded-2xl text-[0.7rem] leading-tight text-center
                    ${active ? "text-brand font-bold" : "text-muted font-semibold"}`}>
                  <span className={`grid place-items-center h-8 w-12 rounded-full transition-colors ${active ? "bg-brand-soft" : ""}`}>
                    <Icon name={it.icon} size={22} stroke={active ? 2.4 : 2} />
                  </span>
                  <span className="max-w-full px-0.5">{tn(it.label)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Desktop: sidebar */}
      <nav aria-label={t("Main")} className="hidden md:flex fixed inset-y-0 left-0 z-20 w-64 flex-col bg-surface border-r border-line px-4 py-8">
        <div className="px-3 pb-8 flex items-center gap-3">
          <Image src="/icon.svg" alt="" width={36} height={36} className="rounded-xl" />
          <div><p className="text-[11px] font-bold tracking-[0.15em] text-brand">2027</p><p className="font-extrabold leading-tight">My Life Planner</p></div>
        </div>
        {sidebar.map((group, gi) => (
          <ul key={gi} className={`flex flex-col gap-1 ${gi ? "mt-6 pt-6 border-t border-line" : ""}`}>
            {group.map((it) => {
              const active = isActive(it, true);
              return (
                <li key={it.href}>
                  <Link href={it.href} aria-current={active ? "page" : undefined}
                    className={`tap flex items-center gap-3 min-h-12 px-3 rounded-2xl text-sm
                      ${active ? "bg-brand-soft text-brand font-bold" : "text-muted font-semibold hover:bg-segment hover:text-ink"}`}>
                    <Icon name={it.icon} size={21} />{t(it.label)}
                  </Link>
                </li>
              );
            })}
          </ul>
        ))}
      </nav>
    </>
  );
}
