-- 2027 – My Life Planner: initial schema (phase 1–2)
-- Every table is private per user, enforced by Row Level Security.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  is_admin boolean not null default false,
  -- set to true by the payment webhook (phase 2b, Razorpay); placeholder for now
  has_access boolean not null default false,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  task_date date not null default current_date,
  start_time time,
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create index tasks_user_date on public.tasks (user_id, task_date);

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  note_date date not null default current_date,
  body text not null default '',
  updated_at timestamptz not null default now(),
  unique (user_id, note_date)
);

create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  target integer not null default 1 check (target between 1 and 100000),
  unit text,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);
create index habits_user on public.habits (user_id);

create table public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  habit_id uuid not null references public.habits (id) on delete cascade,
  log_date date not null,
  value integer not null default 1 check (value >= 0),
  unique (habit_id, log_date)
);
create index habit_logs_user_date on public.habit_logs (user_id, log_date);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  period text not null check (period in ('year', 'month', 'week', 'day')),
  progress integer not null default 0 check (progress between 0 and 100),
  created_at timestamptz not null default now()
);
create index goals_user on public.goals (user_id);

-- Row Level Security: each user sees and changes only their own rows.
alter table public.profiles enable row level security;
alter table public.tasks enable row level security;
alter table public.notes enable row level security;
alter table public.habits enable row level security;
alter table public.habit_logs enable row level security;
alter table public.goals enable row level security;

create policy "own profile read" on public.profiles for select using ((select auth.uid()) = id);
-- users may change their name only; access/admin flags are protected by the trigger below
create policy "own profile update" on public.profiles for update using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "own tasks" on public.tasks for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own notes" on public.notes for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own habits" on public.habits for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own habit logs" on public.habit_logs for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id and exists (select 1 from public.habits h where h.id = habit_id and h.user_id = (select auth.uid())));
create policy "own goals" on public.goals for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Users cannot grant themselves access or admin rights.
create or replace function public.protect_profile_flags()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.role()) = 'authenticated' then
    new.is_admin := old.is_admin;
    new.has_access := old.has_access;
    new.paid_at := old.paid_at;
  end if;
  return new;
end $$;
create trigger profiles_protect_flags before update on public.profiles
  for each row execute function public.protect_profile_flags();

-- Create a profile row for every new sign-up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Profiles for users who signed up before this migration.
insert into public.profiles (id, full_name)
select id, coalesce(raw_user_meta_data ->> 'full_name', '') from auth.users
on conflict (id) do nothing;
