-- Evening habit reminder: only count habits planned for that weekday.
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
    (select count(*)::int from public.habits h where h.user_id = due.user_id and not h.archived
       and (h.days is null or extract(dow from due.d)::smallint = any (h.days))),
    (select count(*)::int from public.habits h join public.habit_logs l on l.habit_id = h.id
       where h.user_id = due.user_id and not h.archived and l.log_date = due.d and l.value >= h.target
       and (h.days is null or extract(dow from due.d)::smallint = any (h.days)))
  from due;
end $$;
revoke execute on function public.mlp_claim_due_reminders() from public, anon, authenticated;
grant execute on function public.mlp_claim_due_reminders() to service_role;
