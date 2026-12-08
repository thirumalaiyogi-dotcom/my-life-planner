import type { Habit, HabitColor } from "./types";

export const HABIT_COLORS: HabitColor[] = ["violet", "green", "blue", "pink", "amber", "teal"];
export const HABIT_EMOJIS = ["💧", "🚶", "🏃", "🏋️", "🧘", "📖", "✍️", "🛏️", "🍎", "🥗", "🚿", "🦷", "💊", "🙏", "🎸", "💻", "📵", "🌅", "☀️", "🌙", "🧹", "💰", "❤️", "⭐"];

/** Soft background + strong accent for a habit (falls back by position so every card has a colour). */
export function habitLook(h: Pick<Habit, "color" | "emoji" | "name">, index = 0) {
  const c = h.color ?? HABIT_COLORS[index % HABIT_COLORS.length];
  return { bg: `var(--hc-${c})`, fg: `var(--hc-${c}-s)`, emoji: h.emoji || guessEmoji(h.name) };
}

const GUESS: [RegExp, string][] = [
  [/water|தண்ணீர்|drink/i, "💧"], [/walk|நட/i, "🚶"], [/run|ஓடு/i, "🏃"], [/gym|exercise|workout|உடற்பயிற்சி|ஜிம்/i, "🏋️"],
  [/medit|yoga|தியான|யோகா/i, "🧘"], [/read|book|படி|புத்தக/i, "📖"], [/journal|write|எழுது/i, "✍️"], [/sleep|தூங்/i, "🛏️"],
  [/fruit|பழம்/i, "🍎"], [/pray|prayer|பிரார்த்|வழிபா/i, "🙏"], [/phone|போன்/i, "📵"], [/wake|எழு/i, "🌅"], [/learn|study|கற்|படிப்பு/i, "💻"],
];
function guessEmoji(name: string) {
  return GUESS.find(([re]) => re.test(name))?.[1] ?? "✨";
}
