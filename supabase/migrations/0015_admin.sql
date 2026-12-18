-- Admin dashboard: read-only numbers for profiles.is_admin = true, plus one switch
-- (give / take away free Pro access). Everything goes through security-definer
-- functions that check is_admin first, so no table policies change.

create or replace function public.mlp_is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select is_admin from public.profiles where id = (select auth.uid())), false)
$$;

-- Let an admin change has_access / paid_at through admin_set_access (still blocks everyone else).
create or replace function public.protect_profile_flags()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.role()) = 'authenticated' then
    new.is_admin := old.is_admin;
    if not public.mlp_is_admin() then
      new.has_access := old.has_access;
      new.paid_at := old.paid_at;
    end if;
  end if;
  return new;
end $$;

create or replace function public.admin_overview()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  result jsonb;
begin
  if not public.mlp_is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;

  with app_users as (
    select p.id, p.full_name, p.has_access, p.paid_at, p.created_at, u.email, u.last_sign_in_at
    from public.profiles p join auth.users u on u.id = p.id
  ),
  activity as (
    select user_id, created_at::date as d from public.tasks where created_at > now() - interval '30 days'
    union all select user_id, log_date from public.habit_logs where log_date > current_date - 30
    union all select user_id, log_date from public.health_logs where log_date > current_date - 30
    union all select user_id, log_date from public.growth_logs where log_date > current_date - 30
  )
  select jsonb_build_object(
    'total', (select count(*) from app_users),
    'pro_paid', (select count(*) from app_users where paid_at is not null),
    'free_access', (select count(*) from app_users where has_access and paid_at is null),
    'free_plan', (select count(*) from app_users where not has_access),
    'new_7d', (select count(*) from app_users where created_at > now() - interval '7 days'),
    'new_30d', (select count(*) from app_users where created_at > now() - interval '30 days'),
    'active_1d', (select count(distinct user_id) from activity where d >= current_date),
    'active_7d', (select count(distinct user_id) from activity where d > current_date - 7),
    'active_30d', (select count(distinct user_id) from activity),
    'revenue_paise', (select coalesce(sum(amount), 0) from public.purchases where status = 'paid'),
    'revenue_30d_paise', (select coalesce(sum(amount), 0) from public.purchases where status = 'paid' and paid_at > now() - interval '30 days'),
    'checkouts', (select count(*) from public.purchases),
    'paid_count', (select count(*) from public.purchases where status = 'paid'),
    'usage', jsonb_build_object(
      'habits', (select count(distinct user_id) from public.habits),
      'tasks', (select count(distinct user_id) from public.tasks),
      'goals', (select count(distinct user_id) from public.goals),
      'health', (select count(distinct user_id) from public.health_logs),
      'money', (select count(distinct user_id) from public.expenses)
    ),
    'days', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'd', g.d,
        'signups', (select count(*) from app_users a where a.created_at::date = g.d),
        'active', (select count(distinct user_id) from activity x where x.d = g.d)
      ) order by g.d), '[]'::jsonb)
      from (select generate_series(current_date - 13, current_date, interval '1 day')::date as d) g
    ),
    'payments', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'email', a.email, 'amount', pu.amount, 'status', pu.status, 'at', coalesce(pu.paid_at, pu.created_at)
      ) order by pu.created_at desc), '[]'::jsonb)
      from (select * from public.purchases order by created_at desc limit 20) pu
      left join app_users a on a.id = pu.user_id
    ),
    'users', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', a.id, 'name', a.full_name, 'email', a.email, 'joined', a.created_at,
        'last_seen', greatest(a.last_sign_in_at, (select max(d) from activity x where x.user_id = a.id)::timestamptz),
        'has_access', a.has_access, 'paid_at', a.paid_at,
        'habits', (select count(*) from public.habits h where h.user_id = a.id and not h.archived),
        'tasks', (select count(*) from public.tasks t where t.user_id = a.id),
        'goals', (select count(*) from public.goals o where o.user_id = a.id)
      ) order by a.created_at desc), '[]'::jsonb)
      from app_users a
    )
  ) into result;
  return result;
end $$;

create or replace function public.admin_set_access(target uuid, on_off boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.mlp_is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  update public.profiles set has_access = on_off where id = target and paid_at is null;
end $$;

revoke execute on function public.admin_overview() from public, anon;
revoke execute on function public.admin_set_access(uuid, boolean) from public, anon;
grant execute on function public.admin_overview() to authenticated;
grant execute on function public.admin_set_access(uuid, boolean) to authenticated;
grant execute on function public.mlp_is_admin() to authenticated;
