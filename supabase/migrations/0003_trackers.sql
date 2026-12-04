-- Phase 3: health, personal development and finance trackers. Private per user (RLS).

create table public.health_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  log_date date not null,
  water_glasses integer not null default 0 check (water_glasses between 0 and 50),
  steps integer not null default 0 check (steps between 0 and 200000),
  workout_min integer not null default 0 check (workout_min between 0 and 1440),
  workout_type text,
  sleep_hours numeric(3,1) not null default 0 check (sleep_hours between 0 and 24),
  meditation_min integer not null default 0 check (meditation_min between 0 and 1440),
  healthy_meals integer not null default 0 check (healthy_meals between 0 and 10),
  food_note text,
  unique (user_id, log_date)
);

create table public.growth_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  log_date date not null,
  reading_pages integer not null default 0 check (reading_pages between 0 and 5000),
  book_title text,
  learning_min integer not null default 0 check (learning_min between 0 and 1440),
  learning_topic text,
  skill_min integer not null default 0 check (skill_min between 0 and 1440),
  skill_name text,
  gratitude text,
  reflection text,
  unique (user_id, log_date)
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  spent_on date not null default current_date,
  amount numeric(12,2) not null check (amount > 0),
  category text not null,
  note text,
  created_at timestamptz not null default now()
);
create index expenses_user_date on public.expenses (user_id, spent_on);

create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  amount numeric(12,2) not null check (amount >= 0),
  unique (user_id, month)
);

create table public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  target numeric(12,2) not null check (target > 0),
  saved numeric(12,2) not null default 0 check (saved >= 0),
  created_at timestamptz not null default now()
);

alter table public.health_logs enable row level security;
alter table public.growth_logs enable row level security;
alter table public.expenses enable row level security;
alter table public.budgets enable row level security;
alter table public.savings_goals enable row level security;

create policy "own health logs" on public.health_logs for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own growth logs" on public.growth_logs for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own expenses" on public.expenses for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own budgets" on public.budgets for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own savings goals" on public.savings_goals for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
