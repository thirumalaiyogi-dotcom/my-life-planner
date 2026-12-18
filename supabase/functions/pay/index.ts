// ₹99 one-time unlock with Razorpay Standard Checkout.
// Called by a signed-in user (Authorization: Bearer <user JWT>):
//   { action: "order" }  → creates a Razorpay order and returns { order_id, key_id, amount, currency }
//   { action: "verify", order_id, payment_id, signature } → checks the signature and unlocks the account
// Secrets (Supabase → Edge Functions → Secrets): RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.120.0";

const PRICE_PAISE = 9900;
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

async function hmacHex(secret: string, message: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function sameText(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  const keyId = Deno.env.get("RAZORPAY_KEY_ID");
  const keySecret = Deno.env.get("RAZORPAY_KEY_SECRET");
  if (!keyId || !keySecret) return json({ error: "Payments are not set up yet." }, 503);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: auth } = await admin.auth.getUser(jwt);
  const user = auth?.user;
  if (!user) return json({ error: "Please sign in again." }, 401);

  let body: { action?: string; order_id?: string; payment_id?: string; signature?: string };
  try { body = await req.json(); } catch { return json({ error: "Bad request" }, 400); }

  const { data: profile } = await admin.from("profiles").select("has_access").eq("id", user.id).maybeSingle();
  if (profile?.has_access) return json({ unlocked: true });

  if (body.action === "order") {
    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Basic " + btoa(`${keyId}:${keySecret}`) },
      body: JSON.stringify({ amount: PRICE_PAISE, currency: "INR", receipt: `mlp_${user.id.slice(0, 8)}_${Date.now()}`, notes: { user_id: user.id, product: "pro_lifetime" } }),
    });
    const order = await res.json();
    if (!res.ok || !order.id) return json({ error: order?.error?.description ?? "Could not start the payment." }, 502);
    const { error } = await admin.from("purchases").insert({ user_id: user.id, order_id: order.id, amount: order.amount, currency: order.currency });
    if (error) return json({ error: error.message }, 500);
    return json({ order_id: order.id, key_id: keyId, amount: order.amount, currency: order.currency, email: user.email ?? "" });
  }

  if (body.action === "verify") {
    const { order_id, payment_id, signature } = body;
    if (!order_id || !payment_id || !signature) return json({ error: "Missing payment details." }, 400);
    const expected = await hmacHex(keySecret, `${order_id}|${payment_id}`);
    if (!sameText(expected, signature)) return json({ error: "Payment could not be verified." }, 400);
    const { data: p } = await admin.from("purchases").select("id,user_id").eq("order_id", order_id).maybeSingle();
    if (!p || p.user_id !== user.id) return json({ error: "This payment is not for this account." }, 403);
    const now = new Date().toISOString();
    await admin.from("purchases").update({ status: "paid", payment_id, paid_at: now }).eq("id", p.id);
    const { error } = await admin.from("profiles").update({ has_access: true, paid_at: now }).eq("id", user.id);
    if (error) return json({ error: error.message }, 500);
    return json({ unlocked: true });
  }

  return json({ error: "Unknown action" }, 400);
});
