// Public values (safe to ship to the browser). Env vars override them.
export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://zjmteojnlgewdzdyrydh.supabase.co";
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_dXeGlyYNLBlgsgflSPGfEQ_GB2ZssGw";

/** Public key for web push (VAPID). The private key lives only in Supabase Vault. */
export const VAPID_PUBLIC_KEY = "BNe4zW4AbsAqkxj54-JERDolG03bdx9WEFjWoBVHX0aYzSIdxRiPFh2a04iq1ZqfAIC-99qkGaw35QI_ef3e3Tg";
