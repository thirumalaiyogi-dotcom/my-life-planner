-- Friends: add each other with a 6-letter code, see each other's habit progress (numbers only,
-- never habit names, tasks, money or health), and send a cheer. All access is through the
-- security-definer functions below; the tables themselves are not readable by other users.

alter table public.profiles add column if not exists friend_code text unique;
alter table public.profiles add column if not exists avatar text;

create or replace function public.mlp_new_friend_code()
returns text language plpgsql volatile set search_path = '' as $$
declare
  abc constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  code text;
begin
  loop
    code := '';
    for i in 1..6 loop
      code := code || substr(abc, 1 + floor(random() * length(abc))::int, 1);
    end loop;
    exit when not exists (select 1 from public.profiles where friend_code = code);
  end loop;
  return code;
end $$;

update public.profiles set friend_code = public.mlp_new_friend_code() where friend_code is null;
alter table public.profiles alter column friend_code set default public.mlp_new_friend_code();

create table public.friendships (
  user_id uuid not null references auth.users (id) on delete cascade,
  friend_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);
alter table public.friendships enable row level security;
create policy "own friendships read" on public.friendships for select using ((select auth.uid()) = user_id);

create table public.cheers (
  from_id uuid not null references auth.users (id) on delete cascade,
  to_id uuid not null references auth.users (id) on delete cascade,
  day date not null default ((now() at time zone 'Asia/Kolkata')::date),
  emoji text not null default '👏' check (char_length(emoji) <= 8),
  created_at timestamptz not null default now(),
  primary key (from_id, to_id, day)
);
alter table public.cheers enable row level security;
create policy "cheers to or from me" on public.cheers for select using ((select auth.uid()) in (from_id, to_id));

-- Add a friend by their code (both sides see each other). Returns the friend's name.
create or replace function public.add_friend(code text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  other uuid;
  other_name text;
begin
  if me is null then raise exception 'Please sign in' using errcode = '42501'; end if;
  select id, full_name into other, other_name from public.profiles where friend_code = upper(trim(code));
  if other is null then raise exception 'No one has this code' using errcode = 'P0002'; end if;
  if other = me then raise exception 'This is your own code' using errcode = '22023'; end if;
  if (select count(*) from public.friendships where user_id = me) >= 50 then
    raise exception 'You can have up to 50 friends' using errcode = '22023';
  end if;
  insert into public.friendships (user_id, friend_id) values (me, other), (other, me) on conflict do nothing;
  return coalesce(nullif(other_name, ''), 'Friend');
end $$;

create or replace function public.remove_friend(friend uuid)
returns void language sql security definer set search_path = '' as $$
  delete from public.friendships
  where (user_id = (select auth.uid()) and friend_id = friend)
     or (user_id = friend and friend_id = (select auth.uid()));
$$;

create or replace function public.send_cheer(friend uuid, emoji text default '👏')
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.friendships where user_id = (select auth.uid()) and friend_id = friend) then
    raise exception 'Not your friend' using errcode = '42501';
  end if;
  insert into public.cheers (from_id, to_id, emoji) values ((select auth.uid()), friend, left(coalesce(emoji, '👏'), 8))
  on conflict (from_id, to_id, day) do update set emoji = excluded.emoji, created_at = now();
end $$;

-- My friends' progress today and this week (numbers only).
create or replace function public.friend_board()
returns table (id uuid, name text, avatar text, done_today int, due_today int, week_pct int, active_days int, cheered boolean, cheers_to_me int)
language sql stable security definer set search_path = '' as $$
  with me as (select (select auth.uid()) as uid, (now() at time zone 'Asia/Kolkata')::date as today),
  people as (
    select f.friend_id as id from public.friendships f, me where f.user_id = me.uid
    union select me.uid from me
  ),
  hab as (
    select h.user_id, h.id, h.target, h.days from public.habits h join people p on p.id = h.user_id where not h.archived
  ),
  days as (select generate_series(me.today - 6, me.today, interval '1 day')::date as d from me),
  due as (
    select hab.user_id, hab.id, days.d, hab.target from hab cross join days
    where hab.days is null or cardinality(hab.days) = 0 or extract(dow from days.d)::smallint = any (hab.days)
  ),
  done as (
    select due.user_id, due.d, due.id from due
    join public.habit_logs l on l.habit_id = due.id and l.log_date = due.d
      and l.value >= case when due.d = (select today from me) then due.target else coalesce(l.goal, due.target) end
  )
  select p.id,
    coalesce(nullif(pr.full_name, ''), 'Friend'),
    pr.avatar,
    (select count(*) from done where done.user_id = p.id and done.d = (select today from me))::int,
    (select count(*) from due where due.user_id = p.id and due.d = (select today from me))::int,
    coalesce((select round(100.0 * (select count(*) from done where done.user_id = p.id) / nullif(count(*), 0)) from due where due.user_id = p.id), 0)::int,
    (select count(distinct d) from done where done.user_id = p.id)::int,
    exists (select 1 from public.cheers c, me where c.from_id = me.uid and c.to_id = p.id and c.day = me.today),
    (select count(*) from public.cheers c, me where c.to_id = me.uid and c.from_id = p.id and c.day = me.today)::int
  from people p join public.profiles pr on pr.id = p.id;
$$;

revoke execute on function public.add_friend(text), public.remove_friend(uuid), public.send_cheer(uuid, text), public.friend_board() from public, anon;
grant execute on function public.add_friend(text), public.remove_friend(uuid), public.send_cheer(uuid, text), public.friend_board() to authenticated;
