"use client";

import { useSyncExternalStore } from "react";

/** Who the person is, so examples and ready-made habits fit them. Kept on this device. */
export type Role = "student" | "work" | "business" | "other";
const KEY = "mlp-role";
const EVENT = "mlp-role";

function read(): Role | null {
  try { const r = localStorage.getItem(KEY); return r === "student" || r === "work" || r === "business" || r === "other" ? r : null; } catch { return null; }
}
function subscribe(fn: () => void) {
  window.addEventListener(EVENT, fn); window.addEventListener("storage", fn);
  return () => { window.removeEventListener(EVENT, fn); window.removeEventListener("storage", fn); };
}
export function useRole(): Role | null { return useSyncExternalStore(subscribe, read, () => null); }
export function setRole(r: Role) {
  try { localStorage.setItem(KEY, r); } catch {}
  window.dispatchEvent(new Event(EVENT));
}

export const ROLES: [Role, string, string][] = [
  ["student", "🎓", "Student"],
  ["work", "💼", "Working"],
  ["business", "🏪", "Business"],
  ["other", "🙂", "Someone else"],
];

/** One-tap task ideas in "+ Add". */
export const TASK_IDEAS: Record<Role, string[]> = {
  student: ["Study for 1 hour", "Finish assignment", "Revise today's notes", "Prepare for exam", "Project work", "Call family"],
  work: ["Reply to emails", "Team meeting", "Finish the report", "Plan tomorrow", "Pay a bill", "Gym"],
  business: ["Follow up with client", "Check today's accounts", "Supplier call", "Post on social media", "Team review", "Plan the week"],
  other: ["Walk 30 minutes", "Buy groceries", "Pay a bill", "Call family", "Clean the room", "Read 20 pages"],
};

export const TASK_EXAMPLE: Record<Role, string> = {
  student: "e.g. Tomorrow 5pm lab record",
  work: "e.g. Tomorrow 10am client call",
  business: "e.g. Tomorrow 11am supplier call",
  other: "e.g. Tomorrow 6pm walk",
};

/** Habits ticked first in onboarding (names from the starter list). */
export const STARTER_PICKS: Record<Role, string[]> = {
  student: ["Study for 1 hour", "Drink 8 glasses of water", "Sleep before 11 pm"],
  work: ["Plan tomorrow's top 3", "Exercise", "Drink 8 glasses of water"],
  business: ["Review the day's accounts", "Walk 30 minutes", "Read 10 pages"],
  other: ["Drink 8 glasses of water", "Walk 30 minutes", "Read 10 pages"],
};
