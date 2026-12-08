-- Habit colour + emoji, and important dates (birthdays, trips, exams…) with a morning push.
alter table public.habits
  add column color text check (color in ('violet', 'green', 'blue', 'pink', 'amber', 'teal')),
  add column emoji text check (char_length(emoji) between 1 and 16);

create table public.important_dates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  kind text not null default 'event' check (kind in ('birthday', 'anniversary', 'trip', 'exam', 'event', 'other')),
  start_date date not null,
  end_date date check (end_date is null or end_date >= start_date),
  yearly boolean not null default false,
  remind boolean not null default true,
  notified_on date,
  created_at timestamptz not null default now()
);
create index important_dates_user on public.important_dates (user_id, start_date);
alter table public.important_dates enable row level security;
create policy "own important dates" on public.important_dates for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Server-only: dates that are today or tomorrow, once a day after 8 am local time.
create or replace function public.mlp_claim_due_date_reminders()
returns table (user_id uuid, lang text, title text, kind text, is_today boolean)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  return query
  with c as (
    select d.id, d.user_id, coalesce(r.lang, 'en') as lang, d.title, d.kind, d.start_date, d.yearly, d.notified_on,
      (now() at time zone coalesce(r.tz, 'Asia/Kolkata')) as local_now
    from public.important_dates d
    left join public.reminder_settings r on r.user_id = d.user_id
    where d.remind and exists (select 1 from public.push_subscriptions p where p.user_id = d.user_id)
  ), due as (
    select c.*, (case when c.yearly then to_char(c.start_date, 'MM-DD') = to_char(c.local_now, 'MM-DD')
                      else c.start_date = c.local_now::date end) as today_hit
    from c
    where c.local_now::time >= time '08:00'
      and c.notified_on is distinct from c.local_now::date
      and (case when c.yearly then to_char(c.start_date, 'MM-DD') in (to_char(c.local_now, 'MM-DD'), to_char(c.local_now + interval '1 day', 'MM-DD'))
                else c.start_date in (c.local_now::date, (c.local_now + interval '1 day')::date) end)
  ), mark as (
    update public.important_dates d set notified_on = due.local_now::date from due where d.id = due.id
  )
  select due.user_id, due.lang, due.title, due.kind, due.today_hit from due;
end $$;
revoke execute on function public.mlp_claim_due_date_reminders() from public, anon, authenticated;
grant execute on function public.mlp_claim_due_date_reminders() to service_role;
