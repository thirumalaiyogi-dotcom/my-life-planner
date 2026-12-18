-- Streak freeze: mark a missed day as a rest day for every habit, so streaks keep going.
-- 2 per calendar month, only for the last few days (a repair, not a way to pre-skip weeks).
create table public.streak_freezes (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);
alter table public.streak_freezes enable row level security;
create policy "own freezes read" on public.streak_freezes for select using ((select auth.uid()) = user_id);
create policy "own freezes add" on public.streak_freezes for insert with check ((select auth.uid()) = user_id);

create or replace function public.check_streak_freeze()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.day < current_date - 3 or new.day > current_date then
    raise exception 'A freeze can only cover the last few days' using errcode = '22023';
  end if;
  if (select count(*) from public.streak_freezes
      where user_id = new.user_id and date_trunc('month', created_at) = date_trunc('month', now())) >= 2 then
    raise exception 'No freezes left this month' using errcode = '22023';
  end if;
  return new;
end $$;
create trigger streak_freeze_check before insert on public.streak_freezes
  for each row execute function public.check_streak_freeze();
