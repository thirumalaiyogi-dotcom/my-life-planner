-- Reminders: web push subscriptions, per-user reminder times, and a 5-minute cron that calls
-- the send-reminders Edge Function. VAPID keys and the cron secret live in Supabase Vault
-- (names: mlp_vapid_public, mlp_vapid_private, mlp_cron_secret) and are added outside this file.

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

create table public.reminder_settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  morning_on boolean not null default true,
  morning_time time not null default '07:00',
  evening_on boolean not null default true,
  evening_time time not null default '20:30',
  tz text not null default 'Asia/Kolkata' check (char_length(tz) between 1 and 64),
  lang text not null default 'en' check (lang in ('en', 'ta')),
  last_morning date,
  last_evening date,
  updated_at timestamptz not null default now()
);

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint text not null unique check (char_length(endpoint) between 10 and 1000),
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
create index push_subscriptions_user on public.push_subscriptions (user_id);

alter table public.reminder_settings enable row level security;
alter table public.push_subscriptions enable row level security;

create policy "own reminder settings" on public.reminder_settings for all
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own push subscriptions read" on public.push_subscriptions for select using ((select auth.uid()) = user_id);
create policy "own push subscriptions delete" on public.push_subscriptions for delete using ((select auth.uid()) = user_id);

-- Save this browser's subscription for the signed-in user (moves it over if another account used this device).
create or replace function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'not signed in'; end if;
  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth)
  values ((select auth.uid()), p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth;
end $$;
revoke execute on function public.save_push_subscription(text, text, text) from public, anon;
grant execute on function public.save_push_subscription(text, text, text) to authenticated;

-- Server-only: push keys and the cron secret, for the Edge Function.
create or replace function public.mlp_push_config()
returns jsonb language sql security definer set search_path = '' as $$
  select jsonb_object_agg(name, decrypted_secret) from vault.decrypted_secrets
  where name in ('mlp_vapid_public', 'mlp_vapid_private', 'mlp_cron_secret');
$$;
revoke execute on function public.mlp_push_config() from public, anon, authenticated;
grant execute on function public.mlp_push_config() to service_role;

-- Server-only: reminders due now (within 15 minutes after the chosen local time, once per day).
-- Marks them sent and returns what each message needs.
create or replace function public.mlp_claim_due_reminders()
returns table (user_id uuid, kind text, lang text, tasks_today int, habits_total int, habits_done int)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  return query
  with s as (
    select r.*, (now() at time zone r.tz) as local_ts from public.reminder_settings r
    where exists (select 1 from public.push_subscriptions p where p.user_id = r.user_id)
  ), due as (
    select s.user_id, 'morning'::text as kind, s.lang, s.local_ts::date as d from s
    where s.morning_on and s.local_ts::time >= s.morning_time and s.local_ts::time < s.morning_time + interval '15 minutes'
      and s.last_morning is distinct from s.local_ts::date
    union all
    select s.user_id, 'evening', s.lang, s.local_ts::date from s
    where s.evening_on and s.local_ts::time >= s.evening_time and s.local_ts::time < s.evening_time + interval '15 minutes'
      and s.last_evening is distinct from s.local_ts::date
  ), mark_m as (
    update public.reminder_settings r set last_morning = due.d from due where due.kind = 'morning' and r.user_id = due.user_id
  ), mark_e as (
    update public.reminder_settings r set last_evening = due.d from due where due.kind = 'evening' and r.user_id = due.user_id
  )
  select due.user_id, due.kind, due.lang,
    (select count(*)::int from public.tasks t where t.user_id = due.user_id and t.task_date = due.d and not t.done),
    (select count(*)::int from public.habits h where h.user_id = due.user_id and not h.archived),
    (select count(*)::int from public.habits h join public.habit_logs l on l.habit_id = h.id
       where h.user_id = due.user_id and not h.archived and l.log_date = due.d and l.value >= h.target)
  from due;
end $$;
revoke execute on function public.mlp_claim_due_reminders() from public, anon, authenticated;
grant execute on function public.mlp_claim_due_reminders() to service_role;

-- Every 5 minutes, ask the Edge Function to send due reminders.
select cron.schedule('mlp-send-reminders', '*/5 * * * *', $cron$
  select net.http_post(
    url := 'https://zjmteojnlgewdzdyrydh.supabase.co/functions/v1/send-reminders',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'mlp_cron_secret')),
    body := '{}'::jsonb,
    timeout_milliseconds := 10000
  );
$cron$);
