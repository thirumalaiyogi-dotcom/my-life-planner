-- Admins by email, so the owner is admin even before their first sign-in.
-- Rows are added by hand in SQL (not kept in this repo). Counts only once the email is confirmed.
create table if not exists public.admin_emails (email text primary key);
alter table public.admin_emails enable row level security;

create or replace function public.mlp_is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select is_admin from public.profiles where id = (select auth.uid())), false)
    or exists (
      select 1 from auth.users u join public.admin_emails a on lower(a.email) = lower(u.email)
      where u.id = (select auth.uid()) and u.email_confirmed_at is not null
    )
$$;
