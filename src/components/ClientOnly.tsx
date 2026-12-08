"use client";

import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { t } from "@/lib/t";

const subscribe = () => () => {};

const bar = (w: string, h = "h-3.5") => <div className={`skel ${h}`} style={{ width: w }} />;
const card = (children: React.ReactNode, cls = "") => <div className={`rounded-3xl bg-surface shadow-card p-4 flex flex-col gap-3 ${cls}`}>{children}</div>;
const rows = (n: number) => Array.from({ length: n }, (_, i) => (
  <div key={i} className="flex items-center gap-3"><div className="skel size-10 !rounded-full shrink-0" /><div className="flex-1 flex flex-col gap-2">{bar(`${72 - i * 10}%`)}{bar("35%", "h-2.5")}</div></div>
));

/** Placeholder blocks shaped like the screen that is loading, so the page does not jump when it appears. */
export function Skeleton() {
  const path = usePathname() ?? "/";
  const head = <div className="flex flex-col gap-2 mb-1">{bar("7rem", "h-3")}{bar("13rem", "h-7")}</div>;
  let body: React.ReactNode;
  if (path === "/") {
    body = <>
      <div className="skel h-36 !rounded-3xl" />
      <div className="grid grid-cols-7 gap-1.5">{Array.from({ length: 7 }, (_, i) => <div key={i} className="skel h-14 !rounded-2xl" />)}</div>
      <div className="grid grid-cols-2 gap-2.5"><div className="skel h-32 !rounded-3xl" /><div className="skel h-32 !rounded-3xl" /></div>
      {card(<>{bar("8rem", "h-5")}{rows(3)}</>)}
    </>;
  } else if (path.startsWith("/habits")) {
    body = <>{[0, 1, 2].map((k) => <div key={k}>{card(<><div className="flex items-center gap-3"><div className="skel size-11 !rounded-2xl" /><div className="flex-1 flex flex-col gap-2">{bar("55%")}{bar("30%", "h-2.5")}</div></div><div className="grid grid-cols-7 gap-1">{Array.from({ length: 35 }, (_, j) => <div key={j} className="skel aspect-square !rounded-md" />)}</div></>)}</div>)}</>;
  } else if (path.startsWith("/track")) {
    body = <>{card(<div className="grid grid-cols-3 gap-3">{Array.from({ length: 6 }, (_, i) => <div key={i} className="flex flex-col items-center gap-2"><div className="skel size-20 !rounded-full" />{bar("60%", "h-2.5")}</div>)}</div>)}{card(<div className="skel h-40" />)}</>;
  } else if (path.startsWith("/money") || path.startsWith("/reports")) {
    body = <><div className="skel h-32 !rounded-3xl" /><div className="grid grid-cols-2 gap-2.5"><div className="skel h-12 !rounded-2xl" /><div className="skel h-12 !rounded-2xl" /></div>{card(<div className="skel h-36" />)}{card(rows(3))}</>;
  } else {
    body = <>{card(<>{bar("9rem", "h-5")}{rows(4)}</>)}{card(rows(2))}</>;
  }
  return <div className="flex flex-col gap-3.5" aria-busy="true" aria-label={t("Loading…")}>{head}{body}</div>;
}

/**
 * The app screens depend on the user's own clock ("today") and their signed-in data,
 * so they render in the browser only; the server sends a light loading shell.
 */
export default function ClientOnly({ children }: { children: React.ReactNode }) {
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  if (!mounted) return <Skeleton />;
  return <>{children}</>;
}
