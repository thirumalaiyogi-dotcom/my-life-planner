"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import Sheet from "./Sheet";
import { t } from "@/lib/t";

/** Two or three plain lines per screen: what it is for and what to tap. */
export const HELP: Record<string, { title: string; lines: string[] }> = {
  "/": { title: "Home", lines: ["Your day on one page: today's tasks and habits.", "Tap the circle when you finish something.", "Tap + Add to add a task or a habit.", "Swipe a task right to finish it, left to move it to tomorrow."] },
  "/habits": { title: "Habits", lines: ["Things you want to do every day, like reading or walking.", "Tick it each day to grow your 🔥 streak.", "Week shows every habit across the week: ✓ done, ✕ missed, – rest day. Tap a past day to fix it.", "Tap a habit to see its month calendar and streaks."] },
  "/track": { title: "Health & growth", lines: ["Log water, sleep, steps, reading and more.", "Tap a circle to add today's number."] },
  "/planner": { title: "Plan", lines: ["Day: pick a day on the calendar to see or add its tasks.", "Upcoming: every open task in one list, with overdue ones on top.", "Tap a task to add steps or a category.", "Use Important dates for birthdays, exams and trips."] },
  "/progress": { title: "Progress", lines: ["How your week is going: habits, goals and money.", "Open Reports to save or share your report."] },
  "/goals": { title: "Goals", lines: ["Big things you want to reach, like \"Read 24 books\".", "Put a number in the name and tap +1 each time you do one."] },
  "/money": { title: "Money", lines: ["Tap − Expense, type the amount, tap a category: saved.", "Accounts keep each bank, cash and card balance. ⇄ moves money between them.", "Plan: budgets, bills, money lent or borrowed, and savings goals.", "Export & backup saves a PDF, an Excel file or a full backup."] },
  "/reports": { title: "Reports", lines: ["Choose Daily, Weekly or Monthly.", "Status image makes a picture for WhatsApp status. You can also save a PDF."] },
  "/profile": { title: "Profile", lines: ["Language, look and text size are here.", "All other screens (money, goals, health, reports) open from the cards here."] },
  "/review": { title: "Weekly review", lines: ["How your week went, in one screen.", "Pick next week's top 3 and they are added as starred tasks."] },
  "/settings": { title: "Reminders & account", lines: ["Turn on morning and evening reminders.", "Change your name or password."] },
};

export default function HelpButton() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const h = HELP[path];
  if (!h) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={t("Help: what is this page?")}
        className="tap size-12 shrink-0 rounded-full grid place-items-center">
        <span className="size-9 rounded-full bg-surface text-ink ring-2 ring-[color:var(--outline)] grid place-items-center text-base font-black" aria-hidden="true">?</span>
      </button>
      <Sheet open={open} title={t(h.title)} onClose={() => setOpen(false)}>
        <ul className="flex flex-col gap-3 text-[15px] leading-relaxed">
          {h.lines.map((l, i) => (
            <li key={i} className="flex gap-3 rounded-2xl bg-field ring-2 ring-[color:var(--outline)] p-3"><span className="size-8 shrink-0 rounded-full bg-mustard text-[#111] ring-2 ring-[#111] grid place-items-center font-number text-sm">{i + 1}</span><span className="pt-0.5 font-semibold">{t(l)}</span></li>
          ))}
        </ul>
        <button type="button" onClick={() => setOpen(false)} className="tap h-14 rounded-full bg-brand font-display font-extrabold text-lg mt-2">{t("Got it")}</button>
      </Sheet>
    </>
  );
}
