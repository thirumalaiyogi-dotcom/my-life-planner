// Sends web push reminders.
// - Called every 5 minutes by pg_cron with the x-cron-secret header: sends all due reminders.
// - Called by a signed-in user with { test: true }: sends a test notification to that user's devices.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import webpush from "npm:web-push@3.6.7";

const SITE = "https://my-life-planner-hazel.vercel.app";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

type Msg = { title: string; body: string; url: string; tag: string };
type DateDue = { user_id: string; lang: string; title: string; kind: string; is_today: boolean };
const KIND_EMOJI: Record<string, string> = { birthday: "🎂", anniversary: "💍", trip: "✈️", exam: "📝", event: "📅", other: "⭐" };
type TaskDue = { user_id: string; lang: string; title: string; start_time: string };
type Due = { user_id: string; kind: "morning" | "evening"; lang: string; tasks_today: number; habits_total: number; habits_done: number };

function message(d: Due): Msg | null {
  const ta = d.lang === "ta";
  if (d.kind === "morning") {
    const body = d.tasks_today > 0
      ? (ta ? `இன்று ${d.tasks_today} பணிகள் உள்ளன. உங்கள் நாளைத் திட்டமிடுங்கள்.` : `You have ${d.tasks_today} ${d.tasks_today === 1 ? "task" : "tasks"} today. Plan your day.`)
      : (ta ? "இன்றைய பணிகளைச் சேர்த்து நாளை நன்றாகத் தொடங்குங்கள்." : "Add today's tasks and start your day strong.");
    return { title: ta ? "காலை வணக்கம் ☀️" : "Good morning ☀️", body, url: "/planner", tag: "mlp-morning" };
  }
  if (d.habits_total === 0 || d.habits_done >= d.habits_total) return null; // nothing left to nudge
  const left = d.habits_total - d.habits_done;
  return {
    title: ta ? "பழக்கச் சரிபார்ப்பு 🔥" : "Habit check-in 🔥",
    body: ta
      ? `இன்னும் ${left} பழக்கங்கள் மீதம் உள்ளன. உங்கள் தொடரை விடாதீர்கள்!`
      : `${left} ${left === 1 ? "habit" : "habits"} left today. Keep your streak going!`,
    url: "/habits",
    tag: "mlp-evening",
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
  const { data: cfg, error: cfgErr } = await admin.rpc("mlp_push_config");
  if (cfgErr || !cfg?.mlp_vapid_private) return json({ error: "push not configured" }, 500);
  webpush.setVapidDetails(SITE, cfg.mlp_vapid_public, cfg.mlp_vapid_private);

  const body = await req.json().catch(() => ({}));
  const isCron = req.headers.get("x-cron-secret") === cfg.mlp_cron_secret;

  let jobs: { user_id: string; msg: Msg }[] = [];
  if (isCron) {
    const { data, error } = await admin.rpc("mlp_claim_due_reminders");
    if (error) return json({ error: error.message }, 500);
    jobs = ((data ?? []) as Due[]).map((d) => ({ user_id: d.user_id, msg: message(d) })).filter((j): j is { user_id: string; msg: Msg } => j.msg !== null);
    // Per-task reminders ("remind me N minutes before").
    const { data: tasks, error: tErr } = await admin.rpc("mlp_claim_due_task_reminders");
    if (tErr) return json({ error: tErr.message }, 500);
    for (const d of (tasks ?? []) as TaskDue[]) {
      const at = d.start_time.slice(0, 5);
      jobs.push({ user_id: d.user_id, msg: {
        title: `⏰ ${d.title}`,
        body: d.lang === "ta" ? `${at} மணிக்கு` : `At ${at}`,
        url: "/planner", tag: `mlp-task-${d.title}-${at}`,
      } });
    }
    // Important dates (today / tomorrow).
    const { data: dates, error: dErr } = await admin.rpc("mlp_claim_due_date_reminders");
    if (dErr) return json({ error: dErr.message }, 500);
    for (const d of (dates ?? []) as DateDue[]) {
      const ta = d.lang === "ta";
      jobs.push({ user_id: d.user_id, msg: {
        title: `${KIND_EMOJI[d.kind] ?? "📅"} ${d.title}`,
        body: d.is_today ? (ta ? "இன்று!" : "Today!") : (ta ? "நாளை" : "Tomorrow"),
        url: "/planner", tag: `mlp-date-${d.title}`,
      } });
    }
  } else if (body?.test === true) {
    const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: u } = await admin.auth.getUser(jwt);
    if (!u?.user) return json({ error: "unauthorized" }, 401);
    const ta = body.lang === "ta";
    jobs = [{ user_id: u.user.id, msg: {
      title: ta ? "நினைவூட்டல்கள் இயங்குகின்றன ✅" : "Reminders are on ✅",
      body: ta ? "இப்படித்தான் உங்கள் நினைவூட்டல்கள் வரும்." : "This is how your reminders will look.",
      url: "/", tag: "mlp-test",
    } }];
  } else {
    return json({ error: "unauthorized" }, 401);
  }

  if (jobs.length === 0) return json({ sent: 0 });
  const { data: subs } = await admin.from("push_subscriptions").select("id,user_id,endpoint,p256dh,auth")
    .in("user_id", [...new Set(jobs.map((j) => j.user_id))]);

  let sent = 0;
  const gone: string[] = [];
  const errors: string[] = [];
  await Promise.all(jobs.flatMap((j) => (subs ?? []).filter((s) => s.user_id === j.user_id).map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(j.msg), { TTL: 3600, urgency: "normal" });
      sent++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) gone.push(s.id);
      else errors.push(`${code ?? ""} ${(e as Error).message}`.trim());
    }
  })));
  if (gone.length) await admin.from("push_subscriptions").delete().in("id", gone);
  return json({ sent, removed: gone.length, errors: errors.slice(0, 5), devices: subs?.length ?? 0 });
});
