// Razorpay webhook (Razorpay Dashboard → Webhooks → URL …/functions/v1/razorpay-webhook, event: order.paid).
// Safety net: unlocks the account even if the app was closed before the in-app check ran.
// Deploy with JWT verification OFF (Razorpay does not send a Supabase token); the request is
// trusted only when X-Razorpay-Signature matches the raw body signed with RAZORPAY_WEBHOOK_SECRET.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.120.0";

async function hmacHex(secret: string, message: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("POST only", { status: 405 });
  const secret = Deno.env.get("RAZORPAY_WEBHOOK_SECRET");
  if (!secret) return new Response("not set up", { status: 503 });
  const raw = await req.text();
  const given = req.headers.get("x-razorpay-signature") ?? "";
  const expected = await hmacHex(secret, raw);
  if (given.length !== expected.length || given !== expected) return new Response("bad signature", { status: 400 });

  let evt: { event?: string; payload?: { payment?: { entity?: { id?: string; order_id?: string; amount?: number } }; order?: { entity?: { id?: string; amount_paid?: number } } } };
  try { evt = JSON.parse(raw); } catch { return new Response("bad json", { status: 400 }); }
  if (evt.event !== "order.paid" && evt.event !== "payment.captured") return new Response("ignored");

  const orderId = evt.payload?.order?.entity?.id ?? evt.payload?.payment?.entity?.order_id;
  const paymentId = evt.payload?.payment?.entity?.id ?? null;
  if (!orderId) return new Response("no order");

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: p } = await admin.from("purchases").select("id,user_id,amount,status").eq("order_id", orderId).maybeSingle();
  if (!p) return new Response("unknown order"); // not ours; answer 200 so Razorpay stops retrying
  const now = new Date().toISOString();
  if (p.status !== "paid") await admin.from("purchases").update({ status: "paid", payment_id: paymentId, paid_at: now }).eq("id", p.id);
  await admin.from("profiles").update({ has_access: true, paid_at: now }).eq("id", p.user_id).eq("has_access", false);
  return new Response("ok");
});
