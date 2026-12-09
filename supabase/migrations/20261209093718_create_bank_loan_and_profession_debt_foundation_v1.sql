create table if not exists public.bank_economy_settings (
  singleton boolean primary key default true check (singleton),
  loan_fee_percent numeric(5,2) not null default 20 check (loan_fee_percent between 0 and 100),
  loan_block_amount bigint not null default 10000 check (loan_block_amount > 0),
  loan_days_per_block integer not null default 3 check (loan_days_per_block > 0),
  taxi_debt_threshold bigint not null default 25000 check (taxi_debt_threshold > 0),
  taxi_settlement_fee_percent numeric(5,2) not null default 20 check (taxi_settlement_fee_percent between 0 and 100),
  taxi_minimum_respect integer not null default 70 check (taxi_minimum_respect between 0 and 100),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);
insert into public.bank_economy_settings(singleton) values (true) on conflict (singleton) do nothing;

create table if not exists public.profession_debts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  profession text not null,
  outstanding_amount bigint not null default 0 check (outstanding_amount >= 0),
  status text not null default 'active' check (status in ('active','settled','loaned','suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, profession)
);
create index if not exists profession_debts_status_amount_idx on public.profession_debts(status, outstanding_amount desc);

create table if not exists public.bank_loans (
  id uuid primary key default gen_random_uuid(),
  borrower_id uuid not null references auth.users(id),
  profession text not null,
  principal bigint not null check (principal > 0),
  fee_percent numeric(5,2) not null check (fee_percent between 0 and 100),
  fee_amount bigint not null check (fee_amount >= 0),
  total_due bigint not null check (total_due >= principal),
  amount_paid bigint not null default 0 check (amount_paid >= 0 and amount_paid <= total_due),
  disbursed_at timestamptz not null default now(),
  due_at timestamptz not null,
  status text not null default 'active' check (status in ('active','repaid','defaulted')),
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  check (due_at > disbursed_at)
);
create index if not exists bank_loans_borrower_status_idx on public.bank_loans(borrower_id, status);
create index if not exists bank_loans_due_active_idx on public.bank_loans(due_at) where status='active';

create table if not exists public.bank_loan_collateral (
  id uuid primary key default gen_random_uuid(),
  loan_id uuid not null unique references public.bank_loans(id) on delete restrict,
  owner_id uuid not null references auth.users(id),
  asset_type text not null check (asset_type in ('property','vehicle')),
  asset_id uuid not null,
  recorded_value bigint not null check (recorded_value > 0),
  status text not null default 'pledged' check (status in ('pledged','released','forfeited')),
  pledged_at timestamptz not null default now(),
  released_at timestamptz,
  forfeited_at timestamptz
);
create unique index if not exists bank_one_active_pledge_per_asset on public.bank_loan_collateral(asset_type, asset_id) where status='pledged';

create table if not exists public.bank_owned_assets (
  id uuid primary key default gen_random_uuid(),
  source_loan_id uuid not null references public.bank_loans(id),
  previous_owner_id uuid not null references auth.users(id),
  asset_type text not null check (asset_type in ('property','vehicle')),
  asset_id uuid not null,
  recorded_value bigint not null check (recorded_value > 0),
  acquired_at timestamptz not null default now(),
  status text not null default 'held' check (status in ('held','sold','released')),
  unique (asset_type, asset_id)
);

create table if not exists public.bank_loan_events (
  id uuid primary key default gen_random_uuid(),
  loan_id uuid not null references public.bank_loans(id),
  actor_id uuid references auth.users(id),
  event_type text not null check (event_type in ('issued','payment','repaid','defaulted','collateral_released','collateral_forfeited')),
  amount bigint,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists bank_loan_events_loan_created_idx on public.bank_loan_events(loan_id, created_at desc);

alter table public.player_vehicles add column if not exists base_price bigint;
alter table public.player_vehicles add constraint player_vehicles_base_price_positive check (base_price is null or base_price > 0);

alter table public.bank_economy_settings enable row level security;
alter table public.profession_debts enable row level security;
alter table public.bank_loans enable row level security;
alter table public.bank_loan_collateral enable row level security;
alter table public.bank_owned_assets enable row level security;
alter table public.bank_loan_events enable row level security;

revoke all on public.bank_economy_settings, public.profession_debts, public.bank_loans, public.bank_loan_collateral, public.bank_owned_assets, public.bank_loan_events from anon, authenticated;
grant select on public.bank_economy_settings to authenticated;
grant select on public.profession_debts, public.bank_loans, public.bank_loan_collateral to authenticated;
grant select on public.bank_loan_events to authenticated;

create policy bank_settings_read_authenticated on public.bank_economy_settings for select to authenticated using (true);
create policy profession_debts_read_own on public.profession_debts for select to authenticated using (user_id = (select auth.uid()));
create policy bank_loans_read_own on public.bank_loans for select to authenticated using (borrower_id = (select auth.uid()));
create policy bank_collateral_read_owner on public.bank_loan_collateral for select to authenticated using (owner_id = (select auth.uid()));
create policy bank_loan_events_read_borrower on public.bank_loan_events for select to authenticated using (
  exists (select 1 from public.bank_loans l where l.id = bank_loan_events.loan_id and l.borrower_id = (select auth.uid()))
);

comment on table public.bank_economy_settings is 'Central configurable bank loan and profession debt settings for Nexora City.';
comment on table public.profession_debts is 'Server-maintained outstanding debts by player and profession.';
comment on table public.bank_loans is 'Bank loan contracts; repayment is due at due_at with fee included in total_due.';
comment on table public.bank_loan_collateral is 'Whole player-owned property or vehicle pledged to a single active loan.';
comment on table public.bank_owned_assets is 'Assets forfeited to the bank after loan default.';
comment on table public.bank_loan_events is 'Append-only audit events for bank loan lifecycle.';
comment on column public.player_vehicles.base_price is 'System-registered vehicle base price used for bank collateral valuation; null means not yet eligible.';
