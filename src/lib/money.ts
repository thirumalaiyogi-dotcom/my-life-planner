export const CATEGORIES = [
  "Food", "Groceries", "Bills", "Transport", "Shopping", "Health", "Education", "Entertainment", "Family", "Other",
] as const;

export const CATEGORY_COLORS: Record<string, string> = {
  Food: "#6558f5", Groceries: "#2b8bd6", Bills: "#f59e0b", Transport: "#16a878", Shopping: "#db2777",
  Health: "#16a34a", Education: "#7c3aed", Entertainment: "#ea580c", Family: "#0891b2", Other: "#77768a",
};

export const CATEGORY_EMOJI: Record<string, string> = {
  Food: "🍛", Groceries: "🛒", Bills: "🧾", Transport: "🚌", Shopping: "🛍️",
  Health: "💊", Education: "📚", Entertainment: "🎬", Family: "👨‍👩‍👧", Other: "📦",
};

export function inr(n: number): string {
  return "₹" + Math.round(n).toLocaleString("en-IN");
}

/* ───────── Personal money manager ───────── */

export type TxType = "expense" | "income" | "transfer";
export type CatKind = "expense" | "income";
export type Cat = { id: string; kind: CatKind; name: string; label: string | null; emoji: string; color: string | null; parent_id: string | null; sort: number };
export type AccountKind = "cash" | "bank" | "card" | "wallet" | "other";
export type Account = { id: string; name: string; kind: AccountKind; opening: number; emoji: string; color: string | null; archived: boolean; sort: number };
export type Balance = { money_in: number; money_out: number; balance: number };
/** One row of the money list: an expense, an income or a transfer between own accounts. */
export type Tx = {
  id: string; type: TxType; date: string; time: string | null; amount: number;
  category: string | null; subcategory: string | null; account_id: string | null; to_account: string | null;
  method: string | null; note: string | null; receipt: string | null; schedule_id: string | null;
};
export type Every = "once" | "daily" | "weekly" | "monthly" | "yearly";
export type Schedule = {
  id: string; title: string; kind: CatKind; amount: number; category: string; subcategory: string | null; account_id: string | null;
  method: string | null; every: Every; next_on: string; end_on: string | null; auto: boolean; remind_days: number; active: boolean;
};
export type Loan = { id: string; person: string; direction: "lent" | "borrowed"; amount: number; given_on: string; due_on: string | null; account_id: string | null; note: string | null; closed: boolean };
export type LoanPayment = { id: string; loan_id: string; amount: number; paid_on: string; account_id: string | null; note: string | null };
export type MoneySettings = { daily_limit: number | null; alert_pct: number };

/** Shown names of the built-in categories (the saved key never changes, so old entries keep working). */
export const DEFAULT_LABEL: Record<CatKind, Record<string, string>> = {
  expense: {
    Food: "Food & Restaurants", Groceries: "Groceries", Rent: "House Rent", Bills: "Electricity & Water", Transport: "Transport & Fuel",
    Shopping: "Shopping", Health: "Medical", Education: "Education", Entertainment: "Entertainment", Mobile: "Mobile & Internet",
    EMI: "EMI & Loans", Insurance: "Insurance", Travel: "Travel", "Personal care": "Personal Care", Other: "Other Expenses", Family: "Family",
  },
  income: {
    Salary: "Salary", Business: "Business Income", Freelance: "Freelance", Investments: "Investments", Rent: "Rental Income",
    Interest: "Interest", Other: "Other Income", Gift: "Gift",
  },
};

/** Ways of paying. They are not accounts: the money still comes from the account picked. */
export const METHODS: [string, string, string][] = [
  ["cash", "Cash", "💵"], ["gpay", "Google Pay", "🟢"], ["phonepe", "PhonePe", "🟣"], ["paytm", "Paytm", "🔵"], ["upi", "Other UPI", "📲"],
  ["debit", "Debit card", "💳"], ["credit", "Credit card", "💳"], ["netbanking", "Net banking", "🏛️"], ["other", "Other", "•"],
];
export const methodLabel = (m: string | null) => METHODS.find(([k]) => k === m)?.[1] ?? null;
export function defaultMethod(kind: AccountKind | undefined): string {
  return kind === "cash" ? "cash" : kind === "card" ? "credit" : kind === "wallet" ? "paytm" : "gpay";
}

export const ACCOUNT_KINDS: [AccountKind, string, string][] = [
  ["cash", "Cash", "💵"], ["bank", "Bank account", "🏦"], ["card", "Credit card", "💳"], ["wallet", "Wallet", "👛"], ["other", "Other", "💼"],
];
/** One-tap starting points when adding an account. */
export const ACCOUNT_PRESETS: { name: string; kind: AccountKind; emoji: string }[] = [
  { name: "SBI", kind: "bank", emoji: "🏦" }, { name: "Indian Bank", kind: "bank", emoji: "🏦" }, { name: "HDFC Bank", kind: "bank", emoji: "🏦" },
  { name: "Cash wallet", kind: "cash", emoji: "💵" }, { name: "Credit card", kind: "card", emoji: "💳" }, { name: "Paytm wallet", kind: "wallet", emoji: "👛" },
];

export const EVERY: [Every, string][] = [["once", "Once"], ["daily", "Every day"], ["weekly", "Every week"], ["monthly", "Every month"], ["yearly", "Every year"]];

export const CAT_COLORS = ["#e8590c", "#2b8a3e", "#5f3dc4", "#f59f00", "#1971c2", "#d6336c", "#0c8599", "#7048e8", "#c92a2a", "#868e96"];
export const CAT_EMOJIS = ["🍛", "🛒", "🏠", "💡", "⛽", "🛍️", "💊", "📚", "🎬", "📱", "🏦", "🛡️", "✈️", "💇", "📦", "☕", "🍺", "🎁", "🧒", "👴", "🙏", "🐄", "🌾", "🛠️", "🚗", "🏍️", "🐶", "🏋️", "💼", "🏪", "💻", "📈", "🏘️", "🪙", "💰", "🧾"];

/** Parse an amount typed by a person: positive, at most 2 decimals, under ₹100 crore. */
export function parseAmount(s: string): number | null {
  const v = Number(String(s).replace(/,/g, "").trim());
  if (!Number.isFinite(v) || v <= 0 || v >= 1e9) return null;
  return Math.round(v * 100) / 100;
}

/** ₹ with paise only when there are any. */
export function inr2(n: number): string {
  const r = Math.round(n * 100) / 100;
  return "₹" + r.toLocaleString("en-IN", { minimumFractionDigits: r % 1 ? 2 : 0, maximumFractionDigits: 2 });
}

export function newId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID()
    : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (Number(c) ^ (Math.random() * 16) >> (Number(c) / 4)).toString(16));
}

export function nowTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
