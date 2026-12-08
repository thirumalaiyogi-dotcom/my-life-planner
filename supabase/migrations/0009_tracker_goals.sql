-- Each person's own daily goals for the health & growth rings (water, steps, sleep…).
alter table public.profiles add column tracker_goals jsonb not null default '{}'::jsonb
  check (jsonb_typeof(tracker_goals) = 'object' and pg_column_size(tracker_goals) < 2000);
