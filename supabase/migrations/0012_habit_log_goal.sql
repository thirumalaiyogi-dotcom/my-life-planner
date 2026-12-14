-- Each check-in remembers the daily target it was made against, so changing a habit's target later
-- never turns past "done" days into missed ones.
alter table public.habit_logs add column if not exists goal integer check (goal is null or goal >= 1);
update public.habit_logs l set goal = h.target from public.habits h where h.id = l.habit_id and l.goal is null;
