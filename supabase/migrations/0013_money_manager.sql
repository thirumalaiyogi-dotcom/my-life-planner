-- Personal money manager: accounts, transfers, recurring entries and bills, lending/borrowing,
-- richer categories (income + expense, colour, subcategories), category budgets, daily limit and receipts.
-- Everything is additive: existing expenses, incomes, budgets, savings goals and categories keep working.
-- Every table is per user (user_id) so a shared "family" ledger can be added later without changing these.

-- 1. Accounts (cash, bank, card, wallet). Balance = opening + money in − money out (worked out, never stored).
create table public.money_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  kind text not null default 'bank' check (kind in ('cash', 'bank', 'card', 'wallet', 'other')),
  opening numeric(14,2) not null default 0 check (abs(opening) < 1e12),
  emoji text not null default '🏦' check (char_length(emoji) between 1 and 16),
  color text check (color ~ '^#[0-9a-fA-F]{6}$'),
  archived boolean not null default false,
  sort integer not null default 0,
  created_at timestamptz not null default now()
);
create index money_accounts_user on public.money_accounts (user_id);

-- 2. Categories for income and expense, defaults included, with colour and one level of subcategories.
--    name is the stable key saved on each entry; label is the shown name (renaming never touches entries).
--    The older expense_categories table is left as it is; its rows are copied in on first visit.
create table public.money_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null default 'expense' check (kind in ('expense', 'income')),
  name text not null check (char_length(name) between 1 and 40),
  label text check (label is null or char_length(label) between 1 and 40),
  emoji text not null default '📦' check (char_length(emoji) between 1 and 16),
  color text check (color is null or color ~ '^#[0-9a-fA-F]{6}$'),
  parent_id uuid references public.money_categories (id) on delete cascade,
  sort integer not null default 100,
  created_at timestamptz not null default now()
);
create unique index money_categories_key on public.money_categories (user_id, kind, coalesce(parent_id, '00000000-0000-0000-0000-000000000000'::uuid), name);

-- 3. Entries (client_id: one per tap, NULLs never clash, so old rows are fine): account, payment method, subcategory, time, receipt, link to a repeating rule, and a client id
--    that stops a double tap (or a retry on bad network) from saving the same entry twice.
alter table public.expenses
  add column if not exists account_id uuid references public.money_accounts (id) on delete set null,
  add column if not exists method text check (method is null or char_length(method) <= 20),
  add column if not exists subcategory text check (subcategory is null or char_length(subcategory) <= 40),
  add column if not exists spent_at time,
  add column if not exists receipt text check (receipt is null or char_length(receipt) <= 200),
  add column if not exists schedule_id uuid,
  add column if not exists client_id uuid;
alter table public.incomes
  add column if not exists account_id uuid references public.money_accounts (id) on delete set null,
  add column if not exists method text check (method is null or char_length(method) <= 20),
  add column if not exists subcategory text check (subcategory is null or char_length(subcategory) <= 40),
  add column if not exists received_at time,
  add column if not exists receipt text check (receipt is null or char_length(receipt) <= 200),
  add column if not exists schedule_id uuid,
  add column if not exists client_id uuid;
create unique index if not exists expenses_client on public.expenses (user_id, client_id);
create unique index if not exists incomes_client on public.incomes (user_id, client_id);
create unique index if not exists expenses_schedule_day on public.expenses (schedule_id, spent_on) where schedule_id is not null;
create unique index if not exists incomes_schedule_day on public.incomes (schedule_id, received_on) where schedule_id is not null;
create index if not exists expenses_account on public.expenses (account_id) where account_id is not null;
create index if not exists incomes_account on public.incomes (account_id) where account_id is not null;
alter table public.expenses add constraint expenses_amount_max check (amount < 1e10);
alter table public.incomes add constraint incomes_amount_max check (amount < 1e10);
alter table public.expenses add constraint expenses_note_len check (note is null or char_length(note) <= 200);

-- 4. Transfers between own accounts: never income or expense.
create table public.money_transfers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  from_account uuid not null references public.money_accounts (id) on delete cascade,
  to_account uuid not null references public.money_accounts (id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0 and amount < 1e10),
  moved_on date not null default current_date,
  moved_at time,
  note text check (note is null or char_length(note) <= 200),
  client_id uuid,
  created_at timestamptz not null default now(),
  check (from_account <> to_account)
);
create index money_transfers_user_date on public.money_transfers (user_id, moved_on);
create unique index money_transfers_client on public.money_transfers (user_id, client_id);

-- 5. Repeating entries and bills. auto = add the entry by itself on the day; otherwise it is a bill to remind and mark paid.
create table public.money_schedules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 60),
  kind text not null default 'expense' check (kind in ('expense', 'income')),
  amount numeric(12,2) not null check (amount > 0 and amount < 1e10),
  category text not null check (char_length(category) between 1 and 40),
  subcategory text check (subcategory is null or char_length(subcategory) <= 40),
  account_id uuid references public.money_accounts (id) on delete set null,
  method text check (method is null or char_length(method) <= 20),
  every text not null default 'monthly' check (every in ('once', 'daily', 'weekly', 'monthly', 'yearly')),
  next_on date not null,
  end_on date,
  auto boolean not null default false,
  remind_days integer not null default 2 check (remind_days between 0 and 30),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index money_schedules_user_next on public.money_schedules (user_id, next_on) where active;
alter table public.expenses add constraint expenses_schedule_fk foreign key (schedule_id) references public.money_schedules (id) on delete set null;
alter table public.incomes add constraint incomes_schedule_fk foreign key (schedule_id) references public.money_schedules (id) on delete set null;

-- 6. Lending and borrowing, with part payments.
create table public.money_loans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  person text not null check (char_length(person) between 1 and 60),
  direction text not null check (direction in ('lent', 'borrowed')),
  amount numeric(12,2) not null check (amount > 0 and amount < 1e10),
  given_on date not null default current_date,
  due_on date,
  account_id uuid references public.money_accounts (id) on delete set null,
  note text check (note is null or char_length(note) <= 200),
  closed boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.money_loan_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  loan_id uuid not null references public.money_loans (id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0 and amount < 1e10),
  paid_on date not null default current_date,
  account_id uuid references public.money_accounts (id) on delete set null,
  note text check (note is null or char_length(note) <= 200),
  created_at timestamptz not null default now()
);
create index money_loans_user on public.money_loans (user_id);
create index money_loan_payments_loan on public.money_loan_payments (loan_id);

-- 7. Budgets per category (every month) and money settings (daily limit, alert level, defaults added once).
create table public.money_category_budgets (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  category text not null check (char_length(category) between 1 and 40),
  amount numeric(12,2) not null check (amount > 0 and amount < 1e10),
  primary key (user_id, category)
);
create table public.money_settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  daily_limit numeric(12,2) check (daily_limit is null or (daily_limit > 0 and daily_limit < 1e10)),
  alert_pct integer not null default 80 check (alert_pct between 50 and 100),
  set_up_at timestamptz not null default now()
);

-- Row level security: only your own rows, and only your own accounts / loans can be linked.
alter table public.money_accounts enable row level security;
alter table public.money_categories enable row level security;
alter table public.money_transfers enable row level security;
alter table public.money_schedules enable row level security;
alter table public.money_loans enable row level security;
alter table public.money_loan_payments enable row level security;
alter table public.money_category_budgets enable row level security;
alter table public.money_settings enable row level security;

create or replace function public.owns_account(a uuid) returns boolean
  language sql stable security invoker set search_path = '' as
$$ select a is null or exists (select 1 from public.money_accounts m where m.id = a and m.user_id = (select auth.uid())) $$;

create policy "own categories" on public.money_categories for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own accounts" on public.money_accounts for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own transfers" on public.money_transfers for all using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id and public.owns_account(from_account) and public.owns_account(to_account));
create policy "own schedules" on public.money_schedules for all using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id and public.owns_account(account_id));
create policy "own loans" on public.money_loans for all using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id and public.owns_account(account_id));
create policy "own loan payments" on public.money_loan_payments for all using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id and public.owns_account(account_id)
    and exists (select 1 from public.money_loans l where l.id = loan_id and l.user_id = (select auth.uid())));
create policy "own category budgets" on public.money_category_budgets for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own money settings" on public.money_settings for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Existing entry policies stay; these extra (restrictive) ones also require a linked account to be your own.
create policy "expense account is yours" on public.expenses as restrictive for all using (true) with check (public.owns_account(account_id));
create policy "income account is yours" on public.incomes as restrictive for all using (true) with check (public.owns_account(account_id));

-- First visit: add the default categories and a Cash wallet once (deleted defaults never come back).
create or replace function public.money_setup() returns void
  language plpgsql security invoker set search_path = '' as
$$
declare uid uuid := (select auth.uid());
begin
  if uid is null then return; end if;
  insert into public.money_settings (user_id) values (uid) on conflict (user_id) do nothing;
  if not found then return; end if;
  insert into public.money_categories (kind, name, emoji, color, sort) values
    ('expense', 'Food', '🍛', '#e8590c', 1), ('expense', 'Groceries', '🛒', '#2b8a3e', 2), ('expense', 'Rent', '🏠', '#5f3dc4', 3),
    ('expense', 'Bills', '💡', '#f59f00', 4), ('expense', 'Transport', '⛽', '#1971c2', 5), ('expense', 'Shopping', '🛍️', '#d6336c', 6),
    ('expense', 'Health', '💊', '#2f9e44', 7), ('expense', 'Education', '📚', '#7048e8', 8), ('expense', 'Entertainment', '🎬', '#e67700', 9),
    ('expense', 'Mobile', '📱', '#1098ad', 10), ('expense', 'EMI', '🏦', '#c92a2a', 11), ('expense', 'Insurance', '🛡️', '#3b5bdb', 12),
    ('expense', 'Travel', '✈️', '#0c8599', 13), ('expense', 'Personal care', '💇', '#ae3ec9', 14), ('expense', 'Other', '📦', '#868e96', 99),
    ('income', 'Salary', '💼', '#2b8a3e', 1), ('income', 'Business', '🏪', '#1971c2', 2), ('income', 'Freelance', '💻', '#7048e8', 3),
    ('income', 'Investments', '📈', '#0c8599', 4), ('income', 'Rent', '🏘️', '#e67700', 5), ('income', 'Interest', '🪙', '#f59f00', 6),
    ('income', 'Other', '💰', '#868e96', 99)
  on conflict do nothing;
  -- Old built-in names still used by existing entries keep a home.
  insert into public.money_categories (kind, name, emoji, color, sort)
    select 'expense', 'Family', '👨‍👩‍👧', '#0891b2', 50 where exists (select 1 from public.expenses e where e.user_id = uid and e.category = 'Family')
  on conflict do nothing;
  insert into public.money_categories (kind, name, emoji, color, sort)
    select 'income', 'Gift', '🎁', '#d6336c', 50 where exists (select 1 from public.incomes i where i.user_id = uid and i.source = 'Gift')
  on conflict do nothing;
  insert into public.money_categories (kind, name, emoji, sort)
    select 'expense', name, emoji, 60 from public.expense_categories where user_id = uid
  on conflict do nothing;
  insert into public.money_accounts (name, kind, emoji, sort) values ('Cash', 'cash', '💵', 0);
end
$$;

-- Balances of all accounts, worked out from every entry, transfer and loan (so they can never drift).
create or replace function public.money_balances()
  returns table (account_id uuid, money_in numeric, money_out numeric, balance numeric)
  language sql stable security invoker set search_path = '' as
$$
  with moves as (
    select account_id a, amount v from public.incomes where account_id is not null
    union all select account_id, -amount from public.expenses where account_id is not null
    union all select to_account, amount from public.money_transfers
    union all select from_account, -amount from public.money_transfers
    union all select account_id, case when direction = 'borrowed' then amount else -amount end from public.money_loans where account_id is not null
    union all select p.account_id, case when l.direction = 'lent' then p.amount else -p.amount end
      from public.money_loan_payments p join public.money_loans l on l.id = p.loan_id where p.account_id is not null
  )
  select m.id, coalesce(sum(v) filter (where v > 0), 0), coalesce(-sum(v) filter (where v < 0), 0), m.opening + coalesce(sum(v), 0)
  from public.money_accounts m left join moves on moves.a = m.id
  group by m.id, m.opening
$$;

-- Repeating entries that switch "auto" on are added for every day that has come (at most 60 at a time).
-- The unique (schedule_id, date) index makes running this twice harmless.
create or replace function public.money_run_schedules() returns integer
  language plpgsql security invoker set search_path = '' as
$$
declare s record; d date; n integer := 0; guard integer;
begin
  for s in select * from public.money_schedules where user_id = (select auth.uid()) and active and auto and next_on <= current_date for update loop
    d := s.next_on; guard := 0;
    while d <= current_date and (s.end_on is null or d <= s.end_on) and guard < 60 loop
      if s.kind = 'expense' then
        insert into public.expenses (spent_on, amount, category, subcategory, note, account_id, method, schedule_id)
          values (d, s.amount, s.category, s.subcategory, s.title, s.account_id, s.method, s.id) on conflict do nothing;
      else
        insert into public.incomes (received_on, amount, source, subcategory, note, account_id, method, schedule_id)
          values (d, s.amount, s.category, s.subcategory, s.title, s.account_id, s.method, s.id) on conflict do nothing;
      end if;
      if found then n := n + 1; end if;
      guard := guard + 1;
      d := case s.every when 'daily' then d + 1 when 'weekly' then d + 7 when 'monthly' then (s.next_on + make_interval(months => guard))::date
                        when 'yearly' then (s.next_on + make_interval(years => guard))::date else 'infinity'::date end;
    end loop;
    update public.money_schedules set next_on = case when d = 'infinity'::date then s.next_on else d end,
      active = not (s.every = 'once' or (s.end_on is not null and d > s.end_on)) where id = s.id;
  end loop;
  return n;
end
$$;

-- Deleting a category (with its entries moved to another one first) is done by the app through these same RLS rules.

-- Receipts: private files under <user id>/..., images or PDF up to 5 MB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('receipts', 'receipts', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf'])
on conflict (id) do nothing;
create policy "own receipts read" on storage.objects for select using (bucket_id = 'receipts' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own receipts add" on storage.objects for insert with check (bucket_id = 'receipts' and (storage.foldername(name))[1] = (select auth.uid())::text);
