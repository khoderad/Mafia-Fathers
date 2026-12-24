-- Commercial Building Units & Dynamic Business Visualization - Nexora City
-- Strictly non-destructive & reversible. Reuses public.residential_buildings, public.residential_units,
-- public.player_wallets, public.wallet_transactions, public.bank_transactions,
-- public.building_service_requests, public.player_store_jobs, public.player_taxi_companies,
-- public.player_realtors, and public.game_logs.
--
-- Also preserves all existing Safe Vault transaction types (safe_deposit, safe_withdrawal, jewelry_sale).

-- ============================================================================
-- 1. Extend public.residential_units with commercial metadata & 3D decor state
-- ============================================================================
alter table public.residential_units
  add column if not exists area_sqm integer not null default 85 check (area_sqm > 0);

-- The legacy label is used by existing storefront panels and must exist before backfill/RPC use.
alter table public.residential_units
  add column if not exists business_label text;

alter table public.residential_units
  add column if not exists business_status text not null default 'for_sale'
  check (business_status in ('for_sale', 'owned_inactive', 'active'));

alter table public.residential_units
  add column if not exists business_type text
  check (business_type is null or business_type in (
    'fashion', 'mobile', 'jewelry', 'auto_parts', 'grocery',
    'gun_shop', 'car_dealer', 'taxi', 'realtor', 'general'
  ));

alter table public.residential_units
  add column if not exists business_name text;

alter table public.residential_units
  add column if not exists business_level smallint not null default 1
  check (business_level between 1 and 10);

alter table public.residential_units
  add column if not exists business_xp integer not null default 0
  check (business_xp >= 0);

alter table public.residential_units
  add column if not exists daily_income bigint not null default 0
  check (daily_income >= 0);

alter table public.residential_units
  add column if not exists staff_count integer not null default 0
  check (staff_count >= 0);

alter table public.residential_units
  add column if not exists for_sale_price bigint
  check (for_sale_price is null or for_sale_price > 0);

alter table public.residential_units
  add column if not exists decor_config jsonb not null default '{}'::jsonb;

-- Backfill existing owned units safely (never deletes or overwrites active labels)
update public.residential_units
set business_status = case
  when owner_id is null then 'for_sale'
  when nullif(trim(coalesce(business_label, '')), '') is not null then 'active'
  else 'owned_inactive'
end
where business_status = 'for_sale' and owner_id is not null;

-- ============================================================================
-- 2. Extend wallet_transactions constraints (preserving ALL prior types)
-- ============================================================================
alter table public.wallet_transactions drop constraint if exists wallet_transactions_type_check;
alter table public.wallet_transactions add constraint wallet_transactions_type_check check (
  transaction_type = any (array[
    'opening_balance','property_purchase','property_sale','residential_rent','salary',
    'career_salary','business_income','passive_income','job_reward','job_task_reward',
    'part_time_job_reward','crime_reward','fine','police_fine','construction','upgrade',
    'business_purchase','recruitment','training','territory_operation','territory_reward',
    'family_operation','family_battle_reward','adjustment','refund','municipal_fee',
    'legal_award','bank_loan_disbursement','bank_debt_settlement','bank_loan_repayment',
    'bank_debt_payment','car_dealer_stock_purchase','car_dealer_sale',
    'bank_deposit','bank_withdrawal','education_fee','license_fee',
    'mobile_purchase','jewelry_purchase','vehicle_purchase',
    'safe_deposit','safe_withdrawal','jewelry_sale',
    'commercial_unit_purchase','commercial_unit_sale'
  ]::text[])
);

alter table public.wallet_transactions drop constraint if exists wallet_transactions_amount_sign_check;
alter table public.wallet_transactions add constraint wallet_transactions_amount_sign_check check (
  (
    transaction_type = any (array[
      'opening_balance','residential_rent','property_sale','salary','career_salary',
      'business_income','passive_income','job_reward','job_task_reward','part_time_job_reward',
      'crime_reward','territory_reward','family_battle_reward','refund',
      'bank_loan_disbursement','car_dealer_sale','bank_withdrawal',
      'safe_withdrawal','jewelry_sale','commercial_unit_sale'
    ]::text[]) and amount > 0
  ) or (
    transaction_type = any (array[
      'property_purchase','business_purchase','fine','police_fine','construction','upgrade',
      'recruitment','training','territory_operation','family_operation','municipal_fee',
      'legal_award','bank_debt_settlement','bank_loan_repayment','bank_debt_payment',
      'car_dealer_stock_purchase','bank_deposit','education_fee','license_fee',
      'mobile_purchase','jewelry_purchase','vehicle_purchase',
      'safe_deposit','commercial_unit_purchase'
    ]::text[]) and amount < 0
  ) or (transaction_type = 'adjustment' and amount <> 0)
);

-- Existing storefront constraint omitted car_dealer despite the store_type constraint allowing it.
alter table public.player_store_jobs drop constraint if exists player_store_jobs_check;
alter table public.player_store_jobs add constraint player_store_jobs_check check (
  ((store_type = 'regular_store' and category = any (array['jewelry','mobile','fashion','auto_parts','grocery']::text[]))
   or (store_type = any (array['gun_shop','car_dealer']::text[]) and category is null))
);

-- ============================================================================
-- 3. Ownership & Business History Tables
-- ============================================================================
create table if not exists public.unit_ownership_history (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.residential_units(id) on delete cascade,
  event_type text not null check (event_type in (
    'purchase', 'resale', 'deed_transfer', 'business_start',
    'business_close', 'decor_update', 'list_for_sale', 'cancel_listing'
  )),
  from_user_id uuid references auth.users(id) on delete set null,
  to_user_id uuid references auth.users(id) on delete set null,
  price bigint,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists unit_ownership_history_unit_idx on public.unit_ownership_history (unit_id, created_at desc);
alter table public.unit_ownership_history enable row level security;
revoke all on public.unit_ownership_history from anon, authenticated;
grant select on public.unit_ownership_history to authenticated;
drop policy if exists unit_ownership_history_read on public.unit_ownership_history;
create policy unit_ownership_history_read on public.unit_ownership_history
  for select to authenticated
  using (
    from_user_id = (select auth.uid())
    or to_user_id = (select auth.uid())
    or exists (
      select 1 from public.residential_units ru
      where ru.id = unit_ownership_history.unit_id and ru.owner_id = (select auth.uid())
    )
    or public.is_city_admin()
  );

create table if not exists public.player_business_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  unit_id uuid references public.residential_units(id) on delete set null,
  business_type text not null,
  business_name text,
  level_snapshot smallint not null default 1,
  xp_snapshot integer not null default 0,
  daily_income_snapshot bigint not null default 0,
  end_reason text not null check (end_reason in ('ownership_transferred', 'unit_sold', 'temporarily_closed')),
  ended_at timestamptz not null default now()
);
create index if not exists player_business_history_user_idx on public.player_business_history (user_id, ended_at desc);
alter table public.player_business_history enable row level security;
revoke all on public.player_business_history from anon, authenticated;
grant select on public.player_business_history to authenticated;
drop policy if exists player_business_history_read on public.player_business_history;
create policy player_business_history_read on public.player_business_history
  for select to authenticated
  using (user_id = (select auth.uid()) or public.is_city_admin());

-- ============================================================================
-- 4. Multi-Unit Realtor Support (max 3 active realtor units per player)
--    Keeps existing public.player_realtors table untouched for compatibility.
-- ============================================================================
create table if not exists public.player_realtor_units (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  unit_id uuid not null unique references public.residential_units(id) on delete cascade,
  office_name text not null,
  status text not null default 'active' check (status in ('active', 'inactive', 'closed')),
  level smallint not null default 1 check (level between 1 and 10),
  xp integer not null default 0 check (xp >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists player_realtor_units_user_idx on public.player_realtor_units (user_id, status);
alter table public.player_realtor_units enable row level security;
revoke all on public.player_realtor_units from anon, authenticated;
grant select on public.player_realtor_units to authenticated;
drop policy if exists player_realtor_units_read on public.player_realtor_units;
create policy player_realtor_units_read on public.player_realtor_units
  for select to authenticated
  using (status = 'active' or user_id = (select auth.uid()) or public.is_city_admin());

-- ============================================================================
-- 5. Internal Helper: Archive & deactivate a unit's business cleanly
--    Preserves previous owner's XP/level in player_business_history.
-- ============================================================================
create or replace function public._archive_unit_business_v1(
  p_unit_id uuid,
  p_old_owner uuid,
  p_end_reason text,
  p_reset_decor boolean default true
) returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_u public.residential_units%rowtype;
begin
  select * into v_u from public.residential_units where id = p_unit_id;
  if not found then return; end if;

  if p_old_owner is not null and v_u.business_status = 'active' and v_u.business_type is not null then
    insert into public.player_business_history (
      user_id, unit_id, business_type, business_name,
      level_snapshot, xp_snapshot, daily_income_snapshot, end_reason
    ) values (
      p_old_owner, p_unit_id, v_u.business_type,
      coalesce(v_u.business_name, v_u.business_label),
      coalesce(v_u.business_level, 1),
      coalesce(v_u.business_xp, 0),
      coalesce(v_u.daily_income, 0),
      p_end_reason
    );
  end if;

  -- Pause/close linked job rows without deleting historical records
  update public.player_store_jobs
  set status = 'closed'
  where unit_id = p_unit_id and status = 'active';

  update public.player_taxi_companies
  set status = 'closed'
  where unit_id = p_unit_id and status = 'active';

  update public.player_realtor_units
  set status = 'inactive', updated_at = now()
  where unit_id = p_unit_id and status = 'active';

  -- Reset unit decor/state based on whether it is a pause or ownership transfer
  if p_end_reason = 'temporarily_closed' then
    update public.residential_units
    set business_status = 'owned_inactive',
        daily_income = 0,
        decor_config = '{}'::jsonb
    where id = p_unit_id;
  else
    update public.residential_units
    set business_status = 'owned_inactive',
        business_type = null,
        business_name = null,
        business_label = null,
        daily_income = 0,
        staff_count = 0,
        for_sale_price = null,
        decor_config = case when p_reset_decor then '{}'::jsonb else decor_config end
    where id = p_unit_id;
  end if;
end;
$function$;
revoke all on function public._archive_unit_business_v1(uuid, uuid, text, boolean) from public, anon, authenticated;

-- ============================================================================
-- 6. RPC: Purchase a VACANT commercial unit (strictly via BANK account balance)
--    Does NOT create a job automatically.
-- ============================================================================
create or replace function public.purchase_commercial_unit_bank_v1(
  p_unit_id uuid,
  p_request_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  u uuid := auth.uid();
  w public.player_wallets%rowtype;
  v_unit public.residential_units%rowtype;
  r jsonb;
  k text;
  v_username text;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_unit_id is null or p_request_id is null then raise exception 'INVALID_REQUEST'; end if;

  select * into w from public.player_wallets where user_id = u for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;

  select response into r
  from public.building_service_requests
  where user_id = u and operation = 'commercial_unit_purchase' and request_id = p_request_id;
  if r is not null then return r || jsonb_build_object('replayed', true); end if;

  select * into v_unit from public.residential_units where id = p_unit_id for update;
  if not found then raise exception 'UNIT_NOT_FOUND'; end if;
  if v_unit.property_use not in ('commercial','shop') then raise exception 'NOT_COMMERCIAL_UNIT'; end if;
  if v_unit.owner_id is not null then raise exception 'UNIT_ALREADY_SOLD'; end if;

  -- Requirement 3.1: Verify BANK account balance (never cash wallet)
  if coalesce(w.bank_account_balance, 0) < v_unit.price then
    raise exception 'NOT_ENOUGH_BANK_BALANCE';
  end if;

  update public.player_wallets
  set bank_account_balance = bank_account_balance - v_unit.price,
      updated_at = now()
  where user_id = u
  returning * into w;

  update public.residential_units
  set owner_id = u,
      business_status = 'owned_inactive',
      business_type = null,
      business_name = null,
      for_sale_price = null,
      decor_config = '{}'::jsonb
  where id = p_unit_id;

  k := 'commercial:buy:' || p_request_id::text;
  insert into public.bank_transactions (
    user_id, transaction_type, amount, balance_after, idempotency_key, reference_id, metadata
  ) values (
    u, 'transfer_out', -v_unit.price, w.bank_account_balance, k, p_unit_id::text,
    jsonb_build_object('purpose', 'commercial_unit_purchase', 'unit_number', v_unit.unit_number)
  );

  insert into public.unit_ownership_history (unit_id, event_type, from_user_id, to_user_id, price, metadata)
  values (p_unit_id, 'purchase', null, u, v_unit.price, jsonb_build_object('payment_source', 'bank_account'));

  if to_regclass('public.game_logs') is not null then
    select username into v_username from public.profiles where id = u;
    insert into public.game_logs (actor_user_id, actor_name, event_type, summary, metadata)
    values (
      u, coalesce(v_username, 'PLAYER'), 'commercial_unit_purchase',
      format('بازیکن %s واحد تجاری %s را با مبلغ %s دلار از حساب بانکی خریداری کرد.', coalesce(v_username, 'PLAYER'), v_unit.unit_number, v_unit.price),
      jsonb_build_object('unit_id', p_unit_id, 'price', v_unit.price)
    );
  end if;

  r := jsonb_build_object(
    'success', true,
    'unit_id', p_unit_id,
    'bank_account_balance', w.bank_account_balance,
    'business_status', 'owned_inactive'
  );
  insert into public.building_service_requests values (u, 'commercial_unit_purchase', p_request_id, r, now());
  return r;
end;
$function$;
revoke all on function public.purchase_commercial_unit_bank_v1(uuid, uuid) from public, anon;
grant execute on function public.purchase_commercial_unit_bank_v1(uuid, uuid) to authenticated;

-- ============================================================================
-- 7. RPC: Buy a commercial unit listed for sale by another owner (bank balance)
--    Archives previous owner's business XP/level & resets decor for new owner.
-- ============================================================================
create or replace function public.buy_resale_commercial_unit_bank_v1(
  p_unit_id uuid,
  p_request_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_buyer uuid := auth.uid();
  v_unit public.residential_units%rowtype;
  v_seller uuid;
  v_price bigint;
  w_buyer public.player_wallets%rowtype;
  w_seller public.player_wallets%rowtype;
  r jsonb;
  v_buyer_name text;
begin
  if v_buyer is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_unit_id is null or p_request_id is null then raise exception 'INVALID_REQUEST'; end if;

  select response into r
  from public.building_service_requests
  where user_id = v_buyer and operation = 'commercial_unit_resale' and request_id = p_request_id;
  if r is not null then return r || jsonb_build_object('replayed', true); end if;

  select * into v_unit from public.residential_units where id = p_unit_id for update;
  if not found then raise exception 'UNIT_NOT_FOUND'; end if;
  if v_unit.property_use not in ('commercial','shop') then raise exception 'NOT_COMMERCIAL_UNIT'; end if;
  if v_unit.owner_id is null or v_unit.for_sale_price is null or v_unit.for_sale_price <= 0 then
    raise exception 'UNIT_NOT_FOR_SALE';
  end if;
  if v_unit.owner_id = v_buyer then raise exception 'CANNOT_BUY_OWN_UNIT'; end if;

  v_seller := v_unit.owner_id;
  v_price := v_unit.for_sale_price;

  -- Lock both wallets in deterministic UUID order to prevent deadlocks
  if v_buyer < v_seller then
    select * into w_buyer from public.player_wallets where user_id = v_buyer for update;
    select * into w_seller from public.player_wallets where user_id = v_seller for update;
  else
    select * into w_seller from public.player_wallets where user_id = v_seller for update;
    select * into w_buyer from public.player_wallets where user_id = v_buyer for update;
  end if;

  if w_buyer.user_id is null or coalesce(w_buyer.bank_account_balance, 0) < v_price then
    raise exception 'NOT_ENOUGH_BANK_BALANCE';
  end if;

  -- Transfer bank balances atomically
  update public.player_wallets
  set bank_account_balance = bank_account_balance - v_price, updated_at = now()
  where user_id = v_buyer returning * into w_buyer;

  update public.player_wallets
  set bank_account_balance = bank_account_balance + v_price, updated_at = now()
  where user_id = v_seller returning * into w_seller;

  -- Archive previous owner's business (keeps XP/level in player_business_history) & clear 3D decor
  perform public._archive_unit_business_v1(p_unit_id, v_seller, 'unit_sold', true);

  -- Transfer ownership
  update public.residential_units
  set owner_id = v_buyer,
      business_status = 'owned_inactive',
      for_sale_price = null
  where id = p_unit_id;

  insert into public.bank_transactions (user_id, transaction_type, amount, balance_after, idempotency_key, reference_id, metadata)
  values (v_buyer, 'transfer_out', -v_price, w_buyer.bank_account_balance, 'commercial:resale_buy:' || p_request_id::text, p_unit_id::text,
          jsonb_build_object('seller_id', v_seller, 'unit_number', v_unit.unit_number));

  insert into public.bank_transactions (user_id, transaction_type, amount, balance_after, idempotency_key, reference_id, metadata)
  values (v_seller, 'transfer_in', v_price, w_seller.bank_account_balance, 'commercial:resale_sell:' || p_request_id::text, p_unit_id::text,
          jsonb_build_object('buyer_id', v_buyer, 'unit_number', v_unit.unit_number));

  insert into public.unit_ownership_history (unit_id, event_type, from_user_id, to_user_id, price, metadata)
  values (p_unit_id, 'resale', v_seller, v_buyer, v_price, jsonb_build_object('payment_source', 'bank_account'));

  if to_regclass('public.game_logs') is not null then
    select username into v_buyer_name from public.profiles where id = v_buyer;
    insert into public.game_logs (actor_user_id, actor_name, event_type, summary, metadata)
    values (v_buyer, coalesce(v_buyer_name, 'PLAYER'), 'commercial_unit_resale',
            format('واحد تجاری %s به مبلغ %s دلار معامله شد.', v_unit.unit_number, v_price),
            jsonb_build_object('unit_id', p_unit_id, 'seller_id', v_seller, 'buyer_id', v_buyer, 'price', v_price));
  end if;

  r := jsonb_build_object(
    'success', true,
    'unit_id', p_unit_id,
    'price', v_price,
    'bank_account_balance', w_buyer.bank_account_balance
  );
  insert into public.building_service_requests values (v_buyer, 'commercial_unit_resale', p_request_id, r, now());
  return r;
end;
$function$;
revoke all on function public.buy_resale_commercial_unit_bank_v1(uuid, uuid) from public, anon;
grant execute on function public.buy_resale_commercial_unit_bank_v1(uuid, uuid) to authenticated;

-- ============================================================================
-- 8. RPC: Activate a business in an owned commercial unit
--    Enforces multi-job limits: max 3 stores, max 3 taxi units, max 3 realtor units.
-- ============================================================================
create or replace function public.activate_commercial_business_v1(
  p_unit_id uuid,
  p_business_type text,
  p_business_name text,
  p_decor_config jsonb default '{}'::jsonb,
  p_request_id uuid default gen_random_uuid()
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  u uuid := auth.uid();
  v_unit public.residential_units%rowtype;
  v_name text := trim(coalesce(p_business_name, ''));
  v_type text := lower(trim(coalesce(p_business_type, '')));
  v_active_stores integer := 0;
  v_active_taxis integer := 0;
  v_active_realtors integer := 0;
  v_daily_income bigint;
  r jsonb;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_unit_id is null then raise exception 'INVALID_REQUEST'; end if;
  if v_type not in ('fashion','mobile','jewelry','auto_parts','grocery','gun_shop','car_dealer','taxi','realtor','general') then
    raise exception 'INVALID_BUSINESS_TYPE';
  end if;
  if char_length(v_name) < 2 or char_length(v_name) > 48 then
    raise exception 'INVALID_BUSINESS_NAME';
  end if;

  select response into r
  from public.building_service_requests
  where user_id = u and operation = 'commercial_business_activate' and request_id = p_request_id;
  if r is not null then return r || jsonb_build_object('replayed', true); end if;

  select * into v_unit from public.residential_units where id = p_unit_id for update;
  if not found or v_unit.owner_id is distinct from u then
    raise exception 'NOT_UNIT_OWNER';
  end if;
  if v_unit.property_use not in ('commercial','shop') then raise exception 'NOT_COMMERCIAL_UNIT'; end if;

  -- Enforce per-category active business limits (excluding this unit if reactivating)
  if v_type = 'taxi' then
    select count(*) into v_active_taxis
    from public.residential_units
    where owner_id = u and business_status = 'active' and business_type = 'taxi' and id <> p_unit_id;
    if v_active_taxis >= 3 then raise exception 'MAX_TAXI_UNITS_REACHED'; end if;
    v_daily_income := 4500;
  elsif v_type = 'realtor' then
    select count(*) into v_active_realtors
    from public.residential_units
    where owner_id = u and business_status = 'active' and business_type = 'realtor' and id <> p_unit_id;
    if v_active_realtors >= 3 then raise exception 'MAX_REALTOR_UNITS_REACHED'; end if;
    v_daily_income := 5200;
  else
    select count(*) into v_active_stores
    from public.residential_units
    where owner_id = u and business_status = 'active'
      and business_type in ('fashion','mobile','jewelry','auto_parts','grocery','gun_shop','car_dealer','general')
      and id <> p_unit_id;
    if v_active_stores >= 3 then raise exception 'MAX_STORE_UNITS_REACHED'; end if;
    v_daily_income := case v_type
      when 'car_dealer' then 9500
      when 'jewelry' then 6800
      when 'gun_shop' then 5800
      when 'mobile' then 4200
      when 'fashion' then 3500
      when 'auto_parts' then 3100
      when 'grocery' then 2400
      else 2200
    end;
  end if;

  update public.residential_units
  set business_status = 'active',
      business_type = v_type,
      business_name = v_name,
      business_label = v_name,
      daily_income = v_daily_income,
      decor_config = coalesce(p_decor_config, '{}'::jsonb),
      for_sale_price = null
  where id = p_unit_id;

  -- Sync linked business registry tables cleanly (each unit gets its own independent row!)
  if v_type = 'taxi' then
    insert into public.player_taxi_companies (user_id, company_name, unit_id, license_fee, status)
    values (u, v_name, p_unit_id, 1000, 'active')
    on conflict (unit_id) do update
      set user_id = u, company_name = excluded.company_name, status = 'active';
  elsif v_type = 'realtor' then
    insert into public.player_realtor_units (user_id, unit_id, office_name, status, updated_at)
    values (u, p_unit_id, v_name, 'active', now())
    on conflict (unit_id) do update
      set user_id = u, office_name = excluded.office_name, status = 'active', updated_at = now();
  else
    insert into public.player_store_jobs (user_id, store_type, store_name, category, unit_id, license_fee, status)
    values (
      u,
      case when v_type in ('gun_shop', 'car_dealer') then v_type else 'regular_store' end,
      v_name,
      case when v_type in ('gun_shop', 'car_dealer') then null when v_type = 'general' then 'grocery' else v_type end,
      p_unit_id,
      case when v_type = 'car_dealer' then 15000 when v_type = 'gun_shop' then 2000 else 1000 end,
      'active'
    )
    on conflict (unit_id) do update
      set user_id = u,
          store_type = excluded.store_type,
          store_name = excluded.store_name,
          category = excluded.category,
          status = 'active';
  end if;

  insert into public.unit_ownership_history (unit_id, event_type, from_user_id, to_user_id, metadata)
  values (p_unit_id, 'business_start', u, u, jsonb_build_object('business_type', v_type, 'business_name', v_name));

  r := jsonb_build_object(
    'success', true,
    'unit_id', p_unit_id,
    'business_status', 'active',
    'business_type', v_type,
    'business_name', v_name,
    'daily_income', v_daily_income
  );
  insert into public.building_service_requests values (u, 'commercial_business_activate', p_request_id, r, now());
  return r;
end;
$function$;
revoke all on function public.activate_commercial_business_v1(uuid, text, text, jsonb, uuid) from public, anon;
grant execute on function public.activate_commercial_business_v1(uuid, text, text, jsonb, uuid) to authenticated;

-- ============================================================================
-- 9. RPC: Temporarily close business (keeps ownership, XP, level & history)
-- ============================================================================
create or replace function public.pause_commercial_business_v1(
  p_unit_id uuid,
  p_request_id uuid default gen_random_uuid()
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  u uuid := auth.uid();
  v_unit public.residential_units%rowtype;
  r jsonb;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_unit from public.residential_units where id = p_unit_id for update;
  if not found or v_unit.owner_id is distinct from u then raise exception 'NOT_UNIT_OWNER'; end if;
  if v_unit.property_use not in ('commercial','shop') then raise exception 'NOT_COMMERCIAL_UNIT'; end if;

  perform public._archive_unit_business_v1(p_unit_id, u, 'temporarily_closed', true);

  insert into public.unit_ownership_history (unit_id, event_type, from_user_id, to_user_id, metadata)
  values (p_unit_id, 'business_close', u, u, jsonb_build_object('preserved_xp', v_unit.business_xp, 'preserved_level', v_unit.business_level));

  r := jsonb_build_object('success', true, 'unit_id', p_unit_id, 'business_status', 'owned_inactive');
  return r;
end;
$function$;
revoke all on function public.pause_commercial_business_v1(uuid, uuid) from public, anon;
grant execute on function public.pause_commercial_business_v1(uuid, uuid) to authenticated;

-- ============================================================================
-- 10. RPC: Update dynamic 3D decor config
-- ============================================================================
create or replace function public.update_commercial_unit_decor_v1(
  p_unit_id uuid,
  p_decor_config jsonb
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  u uuid := auth.uid();
  v_unit public.residential_units%rowtype;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_unit from public.residential_units where id = p_unit_id for update;
  if not found or v_unit.owner_id is distinct from u then raise exception 'NOT_UNIT_OWNER'; end if;
  if v_unit.property_use not in ('commercial','shop') then raise exception 'NOT_COMMERCIAL_UNIT'; end if;

  update public.residential_units
  set decor_config = coalesce(p_decor_config, '{}'::jsonb)
  where id = p_unit_id;

  insert into public.unit_ownership_history (unit_id, event_type, from_user_id, to_user_id, metadata)
  values (p_unit_id, 'decor_update', u, u, coalesce(p_decor_config, '{}'::jsonb));

  return jsonb_build_object('success', true, 'unit_id', p_unit_id, 'decor_config', coalesce(p_decor_config, '{}'::jsonb));
end;
$function$;
revoke all on function public.update_commercial_unit_decor_v1(uuid, jsonb) from public, anon;
grant execute on function public.update_commercial_unit_decor_v1(uuid, jsonb) to authenticated;

-- ============================================================================
-- 11. RPC: List / cancel commercial unit resale listing
-- ============================================================================
create or replace function public.list_commercial_unit_for_sale_v1(
  p_unit_id uuid,
  p_asking_price bigint
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  u uuid := auth.uid();
  v_unit public.residential_units%rowtype;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_unit from public.residential_units where id = p_unit_id for update;
  if not found or v_unit.owner_id is distinct from u then raise exception 'NOT_UNIT_OWNER'; end if;
  if v_unit.property_use not in ('commercial','shop') then raise exception 'NOT_COMMERCIAL_UNIT'; end if;

  if p_asking_price is null or p_asking_price <= 0 then
    update public.residential_units set for_sale_price = null where id = p_unit_id;
    insert into public.unit_ownership_history (unit_id, event_type, from_user_id, to_user_id)
    values (p_unit_id, 'cancel_listing', u, u);
    return jsonb_build_object('success', true, 'for_sale_price', null);
  end if;

  update public.residential_units set for_sale_price = p_asking_price where id = p_unit_id;
  insert into public.unit_ownership_history (unit_id, event_type, from_user_id, to_user_id, price)
  values (p_unit_id, 'list_for_sale', u, null, p_asking_price);

  return jsonb_build_object('success', true, 'for_sale_price', p_asking_price);
end;
$function$;
revoke all on function public.list_commercial_unit_for_sale_v1(uuid, bigint) from public, anon;
grant execute on function public.list_commercial_unit_for_sale_v1(uuid, bigint) to authenticated;

-- ============================================================================
-- 12. RPC: Transfer commercial unit deed (deactivates old business & preserves XP)
-- ============================================================================
create or replace function public.transfer_commercial_unit_deed_v1(
  p_unit_id uuid,
  p_recipient_identifier text,
  p_request_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_owner uuid := auth.uid();
  v_raw text := ltrim(trim(coalesce(p_recipient_identifier, '')), '@');
  v_unit public.residential_units%rowtype;
  v_recip record;
  v_found boolean := false;
  r jsonb;
begin
  if v_owner is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_unit_id is null or p_request_id is null or v_raw = '' then raise exception 'INVALID_REQUEST'; end if;

  select response into r
  from public.building_service_requests
  where user_id = v_owner and operation = 'commercial_unit_transfer' and request_id = p_request_id;
  if r is not null then return r || jsonb_build_object('replayed', true); end if;

  select * into v_unit from public.residential_units where id = p_unit_id for update;
  if not found or v_unit.owner_id is distinct from v_owner then raise exception 'NOT_UNIT_OWNER'; end if;
  if v_unit.property_use not in ('commercial','shop') then raise exception 'NOT_COMMERCIAL_UNIT'; end if;

  if v_raw ~ '^[0-9]{6}$' then
    select id, username, full_name into v_recip from public.profiles where bank_account_number = v_raw limit 1;
    v_found := found;
  end if;
  if not v_found then
    select id, username, full_name into v_recip from public.profiles where lower(username) = lower(v_raw) limit 1;
    v_found := found;
  end if;
  if not v_found then raise exception 'RECIPIENT_NOT_FOUND'; end if;
  if v_recip.id = v_owner then raise exception 'CANNOT_TRANSFER_TO_SELF'; end if;

  -- Archive previous owner's business (keeps XP/level) & wipe old 3D decor
  perform public._archive_unit_business_v1(p_unit_id, v_owner, 'ownership_transferred', true);

  update public.residential_units
  set owner_id = v_recip.id,
      business_status = 'owned_inactive',
      for_sale_price = null
  where id = p_unit_id;

  insert into public.unit_ownership_history (unit_id, event_type, from_user_id, to_user_id, price)
  values (p_unit_id, 'deed_transfer', v_owner, v_recip.id, v_unit.price);

  r := jsonb_build_object(
    'success', true,
    'unit_id', p_unit_id,
    'new_owner_id', v_recip.id,
    'new_owner_username', v_recip.username
  );
  insert into public.building_service_requests values (v_owner, 'commercial_unit_transfer', p_request_id, r, now());
  return r;
end;
$function$;
revoke all on function public.transfer_commercial_unit_deed_v1(uuid, text, uuid) from public, anon;
grant execute on function public.transfer_commercial_unit_deed_v1(uuid, text, uuid) to authenticated;

-- ============================================================================
-- ROLLBACK NOTES (run manually only if reverting this migration):
-- drop function if exists public.transfer_commercial_unit_deed_v1(uuid, text, uuid);
-- drop function if exists public.list_commercial_unit_for_sale_v1(uuid, bigint);
-- drop function if exists public.update_commercial_unit_decor_v1(uuid, jsonb);
-- drop function if exists public.pause_commercial_business_v1(uuid, uuid);
-- drop function if exists public.activate_commercial_business_v1(uuid, text, text, jsonb, uuid);
-- drop function if exists public.buy_resale_commercial_unit_bank_v1(uuid, uuid);
-- drop function if exists public.purchase_commercial_unit_bank_v1(uuid, uuid);
-- drop function if exists public._archive_unit_business_v1(uuid, uuid, text, boolean);
-- drop table if exists public.player_realtor_units;
-- drop table if exists public.player_business_history;
-- drop table if exists public.unit_ownership_history;
-- alter table public.residential_units drop column if exists decor_config,
--   drop column if exists for_sale_price, drop column if exists staff_count,
--   drop column if exists daily_income, drop column if exists business_xp,
--   drop column if exists business_level, drop column if exists business_name,
--   drop column if exists business_type, drop column if exists business_status,
--   drop column if exists area_sqm;
-- ============================================================================
