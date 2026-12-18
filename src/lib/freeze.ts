/** Streak freeze days (shared by every habit). Kept here so isDue() can treat them as rest days. */
export const FREEZES_PER_MONTH = 2;
let frozen = new Set<string>();
export function setFrozenDays(days: Iterable<string>) { frozen = new Set(days); }
export function isFrozen(iso: string) { return frozen.has(iso); }
