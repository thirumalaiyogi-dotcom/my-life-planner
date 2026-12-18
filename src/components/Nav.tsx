"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { t } from "@/lib/t";
import { openAdd } from "@/lib/events";

/** Short tab labels (Tamil words are long); falls back to the normal word in English. */
const tn = (label: string) => { const v = t(`nav:${label}`); return v.startsWith("nav:") ? t(label) : v; };
import Icon, { type IconName } from "./Icon";

type Item = { href: string; label: string; icon: IconName; also?: string[] };

/** Bottom bar: Home · Plan · ➕ · Habits · Money. Profile is the avatar at the top of each main screen. */
const LEFT: Item[] = [
  { href: "/", label: "Home", icon: "today" },
  { href: "/planner", label: "Plan", icon: "planner" },
];
const RIGHT: Item[] = [
  { href: "/habits", label: "Habits", icon: "habits", also: ["/track", "/friends"] },
  { href: "/money", label: "Money", icon: "wallet" },
];
/** Desktop sidebar also lists the screens that live under Profile. */
const SECONDARY: Item[] = [
  { href: "/track", label: "Health", icon: "heart" },
  { href: "/goals", label: "Goals", icon: "goals", also: ["/progress"] },
  { href: "/reports", label: "Reports", icon: "trend" },
  { href: "/profile", label: "Profile", icon: "user", also: ["/settings", "/more"] },
];

function useActive() {
  const path = usePathname();
  const match = (h: string) => (h === "/" ? path === "/" : path === h || path.startsWith(h + "/"));
  return (it: Item, wide: boolean) => match(it.href) || (!wide && (it.also ?? []).some(match));
}

function Tab({ it, active }: { it: Item; active: boolean }) {
  return (
    <li>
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
}

export default function Nav() {
  const isActive = useActive();
  const sidebar = [[...LEFT, ...RIGHT], SECONDARY];
  return (
    <>
      {/* Phone and tablet: bottom bar with a big add button in the middle. */}
      <nav aria-label={t("Main")}
        className="tabbar md:hidden fixed bottom-0 inset-x-0 z-20 px-3 pb-[calc(env(safe-area-inset-bottom)+10px)] pointer-events-none">
        <ul className="pointer-events-auto grid grid-cols-[1fr_1fr_auto_1fr_1fr] items-center gap-1 p-1.5 max-w-xl mx-auto bg-surface rounded-full shadow-card">
          {LEFT.map((it) => <Tab key={it.href} it={it} active={isActive(it, false)} />)}
          <li className="relative z-10 grid place-items-center px-1">
            <button type="button" onClick={() => openAdd("menu")} aria-label={t("Add")} data-tour="add"
              className="tap -mt-7 size-[64px] rounded-full bg-mustard text-[#111] ring-[3px] ring-[#111] shadow-[3px_4px_0_#111] grid place-items-center">
              <Icon name="plus" size={34} stroke={3.2} />
            </button>
          </li>
          {RIGHT.map((it) => <Tab key={it.href} it={it} active={isActive(it, false)} />)}
        </ul>
      </nav>

      {/* Desktop: sidebar */}
      <nav aria-label={t("Main")} className="hidden md:flex fixed inset-y-3 left-3 z-20 w-60 flex-col bg-surface rounded-3xl shadow-card px-4 py-8">
        <div className="px-3 pb-6 flex items-center gap-3">
          <Image src="/icon.svg" alt="" width={36} height={36} className="rounded-xl" />
          <div><p className="font-number text-lg leading-none">2027</p><p className="font-bold leading-tight font-display">My Life Planner</p></div>
        </div>
        <button type="button" onClick={() => openAdd("menu")} data-tour="add" title={t("Add (shortcut: N)")}
          className="tap mb-6 h-12 rounded-full bg-brand font-bold flex items-center justify-center gap-2 shadow-card">
          <Icon name="plus" size={22} stroke={2.8} />{t("Add")}
        </button>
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
