import type { TaskCategory } from "./types";

/** The five task categories: one word and one emoji each, so a list stays calm. */
export const TASK_CATS: [TaskCategory, string, string][] = [
  ["work", "Work", "💼"],
  ["study", "Study", "📚"],
  ["home", "Home & family", "🏠"],
  ["health", "Health", "💪"],
  ["personal", "Personal", "🙂"],
];

export function catInfo(c: TaskCategory | null | undefined) {
  const hit = TASK_CATS.find(([k]) => k === c);
  return hit ? { key: hit[0], label: hit[1], emoji: hit[2] } : null;
}

/** Colour family (the --hc-* tokens) for each category: chip, progress bar and timeline block. */
export const CAT_COLOR: Record<TaskCategory, string> = { work: "blue", study: "violet", home: "amber", health: "green", personal: "pink" };
