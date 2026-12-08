-- Flexibility: own expense categories, income, editable/repeating tasks with a reminder before
-- the start time, and habits on chosen weekdays with a user-defined order.

-- Own expense categories (the 10 built-in ones stay in the app code).
create table public.expense_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  emoji text not null default '📦' check (char_length(emoji) between 1 and 16),
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create table public.incomes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  received_on date not null default current_date,
  amount numeric(12,2) not null check (amount > 0),
  source text not null check (char_length(source) between 1 and 60),
  note text check (char_length(note) <= 200),
  created_at timestamptz not null default now()
);
create index incomes_user_date on public.incomes (user_id, received_on);

alter table public.expense_categories enable row level security;
alter table public.incomes enable row level security;
create policy "own expense categories" on public.expense_categories for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own incomes" on public.incomes for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Tasks: repeat rule and "remind me N minutes before start_time".
alter table public.tasks
  add column repeat text not null default 'none' check (repeat in ('none', 'daily', 'weekly', 'monthly')),
  add column remind_before smallint check (remind_before between 0 and 1440),
  add column reminded_at timestamptz;
create index tasks_due_reminders on public.tasks (task_date) where remind_before is not null and reminded_at is null and not done;

-- Habits: weekdays (0 = Sunday … 6 = Saturday; null = every day) and display order.
alter table public.habits
  add column days smallint[] check (days is null or (cardinality(days) between 1 and 7 and days <@ array[0,1,2,3,4,5,6]::smallint[])),
  add column sort integer not null default 0;

-- Server-only: task reminders due now (start time minus remind_before, in the user's time zone,
-- within the last 30 minutes). Marks them sent and returns what each message needs.
create or replace function public.mlp_claim_due_task_reminders()
returns table (user_id uuid, lang text, title text, start_time time)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  return query
  with c as (
    select t.id, t.user_id, coalesce(r.lang, 'en') as lang, t.title, t.start_time,
      ((t.task_date + t.start_time) - make_interval(mins => t.remind_before)) as remind_local,
      (now() at time zone coalesce(r.tz, 'Asia/Kolkata')) as local_now
    from public.tasks t
    left join public.reminder_settings r on r.user_id = t.user_id
    where t.remind_before is not null and t.reminded_at is null and not t.done and t.start_time is not null
      and t.task_date between current_date - 1 and current_date + 2
      and exists (select 1 from public.push_subscriptions p where p.user_id = t.user_id)
  ), due as (
    select * from c where c.remind_local <= c.local_now and c.remind_local > c.local_now - interval '30 minutes'
  ), mark as (
    update public.tasks t set reminded_at = now() from due where t.id = due.id
  )
  select due.user_id, due.lang, due.title, due.start_time from due;
end $$;
revoke execute on function public.mlp_claim_due_task_reminders() from public, anon, authenticated;
grant execute on function public.mlp_claim_due_task_reminders() to service_role;
