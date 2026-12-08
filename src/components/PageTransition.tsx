"use client";

import { usePathname } from "next/navigation";

/** Fades each screen in when you move between pages. */
export default function PageTransition({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return <div key={path} className="page-in">{children}</div>;
}
