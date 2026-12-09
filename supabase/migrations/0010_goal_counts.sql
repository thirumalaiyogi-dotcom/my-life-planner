-- Goals can be counted ("8 of 24 books") instead of only a percentage.
alter table public.goals
  add column if not exists target numeric check (target is null or target > 0),
  add column if not exists done numeric not null default 0 check (done >= 0),
  add column if not exists unit text check (unit is null or char_length(unit) <= 30);
