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
        className="tabbar md:hidden fixed bottom-0 inset-x-0 z-20 px-3 pb-[calc(env(safe-area-inset-bottom)+10px)] pointer-events-none">
        <ul className={`pointer-events-auto grid ${simple ? "grid-cols-4" : "grid-cols-5"} gap-0.5 p-1.5 max-w-xl mx-auto bg-surface rounded-full shadow-card`}>
          {tabs.map((it) => {
            const active = isActive(it, false);
            return (
              <li key={it.href}>
                <Link href={it.href} aria-current={active ? "page" : undefined}
                  className={`tap flex flex-col items-center justify-center gap-0.5 min-h-14 rounded-full text-[0.7rem] leading-tight text-center font-display
                    ${active ? "bg-mustard text-[#111] font-bold ring-2 ring-[#111]" : "text-ink font-semibold"}`}>
                  <span className="grid place-items-center h-7 w-12">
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
      <nav aria-label={t("Main")} className="hidden md:flex fixed inset-y-3 left-3 z-20 w-60 flex-col bg-surface rounded-3xl shadow-card px-4 py-8">
        <div className="px-3 pb-8 flex items-center gap-3">
          <Image src="/icon.svg" alt="" width={36} height={36} className="rounded-xl" />
          <div><p className="font-number text-lg leading-none">2027</p><p className="font-bold leading-tight font-display">My Life Planner</p></div>
        </div>
        {sidebar.map((group, gi) => (
          <ul key={gi} className={`flex flex-col gap-1 ${gi ? "mt-6 pt-6 border-t border-line" : ""}`}>
            {group.map((it) => {
              const active = isActive(it, true);
              return (
                <li key={it.href}>
                  <Link href={it.href} aria-current={active ? "page" : undefined}
                    className={`tap flex items-center gap-3 min-h-12 px-3 rounded-2xl text-sm
                      ${active ? "bg-mustard text-[#111] font-bold ring-2 ring-[#111]" : "text-ink font-semibold hover:bg-segment"}`}>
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
