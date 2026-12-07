export const CATEGORIES = [
  "Food", "Groceries", "Bills", "Transport", "Shopping", "Health", "Education", "Entertainment", "Family", "Other",
] as const;

export const CATEGORY_COLORS: Record<string, string> = {
  Food: "#4f46e5", Groceries: "#2b8bd6", Bills: "#f59e0b", Transport: "#0f7b5f", Shopping: "#db2777",
  Health: "#16a34a", Education: "#7c3aed", Entertainment: "#ea580c", Family: "#0891b2", Other: "#77768a",
};

export const CATEGORY_EMOJI: Record<string, string> = {
  Food: "🍛", Groceries: "🛒", Bills: "🧾", Transport: "🚌", Shopping: "🛍️",
  Health: "💊", Education: "📚", Entertainment: "🎬", Family: "👨‍👩‍👧", Other: "📦",
};

export function inr(n: number): string {
  return "₹" + Math.round(n).toLocaleString("en-IN");
}
