// Public values (safe to ship to the browser). Env vars override them.
export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://zjmteojnlgewdzdyrydh.supabase.co";
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_dXeGlyYNLBlgsgflSPGfEQ_GB2ZssGw";
