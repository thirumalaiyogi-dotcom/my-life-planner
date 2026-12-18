-- ₹99 one-time unlock through Razorpay.
-- One row per checkout attempt. Only the `pay` / `razorpay-webhook` edge functions
-- (service role) write here; a user can read their own rows.
create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  order_id text not null unique,
  payment_id text,
  amount integer not null,            -- in paise (9900 = ₹99)
  currency text not null default 'INR',
  status text not null default 'created' check (status in ('created', 'paid', 'failed')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index purchases_user on public.purchases (user_id);
alter table public.purchases enable row level security;
create policy "own purchases read" on public.purchases for select using ((select auth.uid()) = user_id);

-- Everyone who signed up before payments started keeps everything, free.
-- (has_access = true with paid_at left empty marks these early users.)
update public.profiles set has_access = true where has_access = false;
