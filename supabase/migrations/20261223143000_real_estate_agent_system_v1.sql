-- Real Estate Agent (مشاور املاک) Complete System - Nexora City
-- Connects to residential_units, player_wallets, wallet_transactions, wallet_economy_requests, profiles, and game_logs.
-- Atomic RPCs:
--   1. register_realtor_job_wallet_v1   (requires owned realtor unit + >=$10,000 capital check [not deducted] + $1,000 fee deducted)
--   2. list_realtor_directory_v1        (returns active realtors with live listing count & star rating)
--   3. create_realtor_listing_v1        (assigns owned property at fixed 90% sale price + 10% commission from DB value; no payout yet)
--   4. cancel_realtor_listing_v1        (seller cancels active listing before sale)
--   5. buy_realtor_listing_wallet_v1    (atomic 3-wallet deal: buyer -90%, seller +90%, realtor +10%, transfers deed, updates stats)
--   6. rate_realtor_listing_v1          (buyer rates realtor 1..5 stars once after deal completion)

alter table public.wallet_economy_requests drop constraint if exists wallet_economy_requests_operation_check;
alter table public.wallet_economy_requests add constraint wallet_economy_requests_operation_check check (
  operation = any (array[
    'property_purchase','property_sale','residential_rent','career_salary','passive_income','career_confirm',
    'complete_job_task','property_mutation','start_crime_operation','resolve_crime_operation','mutate_family_crew',
    'start_regular_job','resolve_regular_job','territory_action','family_battle_action','car_dealer_purchase',
    'car_dealer_sale','part_time_job_action','store_job_register','taxi_job_register','illegal_job_register',
    'realtor_job_register','realtor_list_property','realtor_buy_property'
  ]::text[])
);

-- ============================================================================
-- 1. Active Real Estate Agents
-- ============================================================================
create table if not exists public.player_realtors (
  user_id uuid primary key references auth.users(id) on delete cascade,
  unit_id uuid not null unique references public.residential_units(id) on delete restrict,
  status text not null default 'active' check (status in ('active', 'suspended', 'inactive')),
  license_fee bigint not null default 1000 check (license_fee > 0),
  successful_deals integer not null default 0 check (successful_deals >= 0),
  total_sold_value bigint not null default 0 check (total_sold_value >= 0),
  total_commission_earned bigint not null default 0 check (total_commission_earned >= 0),
  rating_sum numeric(12,2) not null default 0 check (rating_sum >= 0),
  rating_count integer not null default 0 check (rating_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists player_realtors_status_idx on public.player_realtors (status, created_at desc);

alter table public.player_realtors enable row level security;
revoke all on public.player_realtors from anon, authenticated;
grant select on public.player_realtors to authenticated;

drop policy if exists player_realtors_read on public.player_realtors;
create policy player_realtors_read on public.player_realtors
  for select to authenticated
  using (status = 'active' or user_id = auth.uid() or public.is_city_admin());

-- ============================================================================
-- 2. Realtor Property Listings
-- ============================================================================
create table if not exists public.realtor_listings (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.residential_units(id) on delete restrict,
  seller_id uuid not null references auth.users(id) on delete cascade,
  realtor_id uuid not null references public.player_realtors(user_id) on delete restrict,
  property_value bigint not null check (property_value > 0),
  sale_price bigint not null check (sale_price > 0),
  commission_amount bigint not null check (commission_amount >= 0),
  status text not null default 'active' check (status in ('active', 'sold', 'cancelled')),
  buyer_id uuid references auth.users(id) on delete set null,
  sold_at timestamptz,
  buyer_rating smallint check (buyer_rating is null or buyer_rating between 1 and 5),
  created_at timestamptz not null default now()
);

create unique index if not exists realtor_listings_active_unit_uidx
  on public.realtor_listings (unit_id)
  where status = 'active';

create index if not exists realtor_listings_realtor_status_idx on public.realtor_listings (realtor_id, status, created_at desc);
create index if not exists realtor_listings_seller_status_idx on public.realtor_listings (seller_id, status, created_at desc);
create index if not exists realtor_listings_buyer_idx on public.realtor_listings (buyer_id, sold_at desc);

alter table public.realtor_listings enable row level security;
revoke all on public.realtor_listings from anon, authenticated;
grant select on public.realtor_listings to authenticated;

drop policy if exists realtor_listings_read on public.realtor_listings;
create policy realtor_listings_read on public.realtor_listings
  for select to authenticated
  using (
    status = 'active'
    or seller_id = auth.uid()
    or realtor_id = auth.uid()
    or buyer_id = auth.uid()
    or public.is_city_admin()
  );

-- ============================================================================
-- 3. RPC: Register as Real Estate Agent
-- ============================================================================
create or replace function public.register_realtor_job_wallet_v1(
  p_unit_id uuid,
  p_accepted_terms boolean,
  p_request_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_min_capital bigint := 10000;
  v_fee bigint := 1000;
  v_existing jsonb;
  v_unit record;
  v_bldg record;
  v_is_realtor_unit boolean := false;
  v_wallet public.player_wallets%rowtype;
  v_new_balance bigint;
  v_row public.player_realtors%rowtype;
  v_response jsonb;
  v_username text;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_request_id is null then raise exception 'REQUEST_ID_REQUIRED'; end if;
  if coalesce(p_accepted_terms, false) is not true then raise exception 'TERMS_REQUIRED'; end if;
  if p_unit_id is null then raise exception 'UNIT_REQUIRED'; end if;

  select response into v_existing
  from public.wallet_economy_requests
  where user_id = v_user and request_id = p_request_id;
  if found then
    if v_existing->>'operation' <> 'realtor_job_register' then raise exception 'REQUEST_ID_REUSED'; end if;
    return v_existing;
  end if;

  -- Prevent duplicate active realtor job registration.
  if exists (select 1 from public.player_realtors where user_id = v_user) then
    raise exception 'ALREADY_REALTOR';
  end if;

  -- Lock & verify owned realtor building unit.
  select id, building_id, owner_id, property_use, business_label
  into v_unit
  from public.residential_units
  where id = p_unit_id
  for update;

  if not found or v_unit.owner_id is distinct from v_user then
    raise exception 'UNIT_NOT_OWNED';
  end if;

  if nullif(trim(coalesce(v_unit.business_label, '')), '') is not null
     or exists (select 1 from public.player_realtors where unit_id = p_unit_id) then
    raise exception 'UNIT_NOT_VACANT';
  end if;

  select name, building_type into v_bldg
  from public.residential_buildings
  where id = v_unit.building_id;

  v_is_realtor_unit := (
    lower(coalesce(v_unit.property_use, '')) in ('realtor', 'real_estate')
    or lower(coalesce(v_bldg.building_type, '')) in ('realtor', 'real_estate')
    or lower(coalesce(v_bldg.name, '')) like '%realtor%'
    or lower(coalesce(v_bldg.name, '')) like '%real estate%'
    or coalesce(v_bldg.name, '') like '%مشاور%'
    or coalesce(v_bldg.name, '') like '%املاک%'
  );

  if not v_is_realtor_unit then
    raise exception 'REALTOR_UNIT_REQUIRED';
  end if;

  -- Lock wallet: verify >=$10,000 initial capital (NOT deducted), deduct ONLY $1,000 registration fee.
  select * into v_wallet from public.player_wallets where user_id = v_user for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;
  if v_wallet.balance < v_min_capital then
    raise exception 'CAPITAL_REQUIREMENT_NOT_MET';
  end if;
  if v_wallet.balance < v_fee then
    raise exception 'NOT_ENOUGH_CASH';
  end if;

  v_new_balance := v_wallet.balance - v_fee;
  update public.player_wallets
  set balance = v_new_balance, updated_at = now()
  where user_id = v_user;

  insert into public.player_realtors (user_id, unit_id, status, license_fee)
  values (v_user, p_unit_id, 'active', v_fee)
  returning * into v_row;

  update public.residential_units
  set business_label = 'دفتر مشاور املاک'
  where id = p_unit_id;

  insert into public.wallet_transactions (
    user_id, transaction_type, amount, balance_after, idempotency_key, reference_type, reference_id, metadata
  ) values (
    v_user, 'municipal_fee', -v_fee, v_new_balance, p_request_id::text,
    'realtor_license', v_user::text,
    jsonb_build_object('job_type', 'realtor', 'unit_id', p_unit_id, 'capital_verified', v_wallet.balance)
  );

  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'game_logs') then
    select username into v_username from public.profiles where id = v_user;
    insert into public.game_logs (actor_user_id, actor_name, event_type, summary, metadata)
    values (
      v_user,
      coalesce(v_username, 'PLAYER'),
      'job_register',
      format('بازیکن %s شغل مشاور املاک را ثبت کرد (کارمزد ۱٬۰۰۰ دلار).', coalesce(v_username, 'PLAYER')),
      jsonb_build_object('job_type', 'realtor', 'unit_id', p_unit_id, 'license_fee', v_fee)
    );
  end if;

  v_response := jsonb_build_object(
    'success', true,
    'operation', 'realtor_job_register',
    'user_id', v_row.user_id,
    'unit_id', v_row.unit_id,
    'license_fee', v_fee,
    'balance', v_new_balance
  );

  insert into public.wallet_economy_requests (user_id, request_id, operation, response)
  values (v_user, p_request_id, 'realtor_job_register', v_response);

  return v_response;
end;
$function$;

revoke all on function public.register_realtor_job_wallet_v1(uuid, boolean, uuid) from public, anon;
grant execute on function public.register_realtor_job_wallet_v1(uuid, boolean, uuid) to authenticated;

-- ============================================================================
-- 4. RPC: List Active Realtors Directory
-- ============================================================================
create or replace function public.list_realtor_directory_v1()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_result jsonb;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;

  select coalesce(jsonb_agg(row_to_json(t) order by t.rating_avg desc, t.successful_deals desc, t.active_listings_count asc), '[]'::jsonb)
  into v_result
  from (
    select
      r.user_id,
      coalesce(nullif(trim(p.full_name), ''), nullif(trim(p.username), ''), 'مشاور املاک') as display_name,
      coalesce(p.username, 'agent') as username,
      r.successful_deals,
      r.total_sold_value,
      r.total_commission_earned,
      case when r.rating_count > 0 then round((r.rating_sum / r.rating_count)::numeric, 1) else 0::numeric end as rating_avg,
      r.rating_count,
      (
        select count(*)::integer
        from public.realtor_listings l
        where l.realtor_id = r.user_id and l.status = 'active'
      ) as active_listings_count
    from public.player_realtors r
    left join public.profiles p on p.id = r.user_id
    where r.status = 'active'
  ) t;

  return v_result;
end;
$function$;

revoke all on function public.list_realtor_directory_v1() from public, anon;
grant execute on function public.list_realtor_directory_v1() to authenticated;

-- ============================================================================
-- 5. RPC: Create Realtor Listing (NO payout yet; fixed 90% sale price / 10% fee)
-- ============================================================================
create or replace function public.create_realtor_listing_v1(
  p_unit_id uuid,
  p_realtor_id uuid,
  p_request_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_existing jsonb;
  v_unit record;
  v_realtor public.player_realtors%rowtype;
  v_val bigint;
  v_sale bigint;
  v_comm bigint;
  v_listing public.realtor_listings%rowtype;
  v_username text;
  v_realtor_name text;
  v_response jsonb;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_request_id is null then raise exception 'REQUEST_ID_REQUIRED'; end if;
  if p_unit_id is null or p_realtor_id is null then raise exception 'INVALID_PARAMS'; end if;
  if p_realtor_id = v_user then raise exception 'CANNOT_LIST_WITH_SELF'; end if;

  select response into v_existing
  from public.wallet_economy_requests
  where user_id = v_user and request_id = p_request_id;
  if found then
    if v_existing->>'operation' <> 'realtor_list_property' then raise exception 'REQUEST_ID_REUSED'; end if;
    return v_existing;
  end if;

  select id, owner_id, price
  into v_unit
  from public.residential_units
  where id = p_unit_id
  for update;

  if not found or v_unit.owner_id is distinct from v_user then
    raise exception 'UNIT_NOT_OWNED';
  end if;

  if exists (select 1 from public.realtor_listings where unit_id = p_unit_id and status = 'active') then
    raise exception 'ALREADY_LISTED';
  end if;

  select * into v_realtor
  from public.player_realtors
  where user_id = p_realtor_id and status = 'active';
  if not found then
    raise exception 'REALTOR_NOT_ELIGIBLE';
  end if;

  v_val := coalesce(v_unit.price, 0);
  if v_val <= 0 then
    raise exception 'INVALID_PROPERTY_VALUE';
  end if;

  v_sale := round(v_val * 0.90)::bigint;
  v_comm := round(v_val * 0.10)::bigint;

  insert into public.realtor_listings (
    unit_id, seller_id, realtor_id, property_value, sale_price, commission_amount, status
  ) values (
    p_unit_id, v_user, p_realtor_id, v_val, v_sale, v_comm, 'active'
  ) returning * into v_listing;

  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'game_logs') then
    select username into v_username from public.profiles where id = v_user;
    select username into v_realtor_name from public.profiles where id = p_realtor_id;
    insert into public.game_logs (actor_user_id, actor_name, event_type, summary, metadata)
    values (
      v_user,
      coalesce(v_username, 'PLAYER'),
      'property_listing',
      format('بازیکن %s ملک خود را برای فروش به مشاور %s سپرد (قیمت فروش: %s دلار).', coalesce(v_username, 'PLAYER'), coalesce(v_realtor_name, 'AGENT'), v_sale),
      jsonb_build_object('listing_id', v_listing.id, 'unit_id', p_unit_id, 'realtor_id', p_realtor_id, 'sale_price', v_sale, 'commission', v_comm)
    );
  end if;

  v_response := jsonb_build_object(
    'success', true,
    'operation', 'realtor_list_property',
    'listing_id', v_listing.id,
    'unit_id', v_listing.unit_id,
    'realtor_id', v_listing.realtor_id,
    'property_value', v_listing.property_value,
    'sale_price', v_listing.sale_price,
    'commission_amount', v_listing.commission_amount,
    'status', v_listing.status
  );

  insert into public.wallet_economy_requests (user_id, request_id, operation, response)
  values (v_user, p_request_id, 'realtor_list_property', v_response);

  return v_response;
end;
$function$;

revoke all on function public.create_realtor_listing_v1(uuid, uuid, uuid) from public, anon;
grant execute on function public.create_realtor_listing_v1(uuid, uuid, uuid) to authenticated;

-- ============================================================================
-- 6. RPC: Cancel Active Listing (Seller only)
-- ============================================================================
create or replace function public.cancel_realtor_listing_v1(p_listing_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_listing public.realtor_listings%rowtype;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_listing
  from public.realtor_listings
  where id = p_listing_id
  for update;
  if not found or v_listing.seller_id is distinct from v_user then
    raise exception 'LISTING_NOT_FOUND';
  end if;
  if v_listing.status <> 'active' then
    raise exception 'LISTING_NOT_ACTIVE';
  end if;
  update public.realtor_listings set status = 'cancelled' where id = p_listing_id;
  return jsonb_build_object('success', true, 'listing_id', p_listing_id, 'status', 'cancelled');
end;
$function$;

revoke all on function public.cancel_realtor_listing_v1(uuid) from public, anon;
grant execute on function public.cancel_realtor_listing_v1(uuid) to authenticated;

-- ============================================================================
-- 7. RPC: Atomic Property Purchase via Realtor
--    Buyer: -90% | Seller: +90% | Realtor: +10% | Transfers deed & closes listing
-- ============================================================================
create or replace function public.buy_realtor_listing_wallet_v1(
  p_listing_id uuid,
  p_request_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_buyer uuid := auth.uid();
  v_existing jsonb;
  v_listing public.realtor_listings%rowtype;
  v_unit record;
  v_realtor public.player_realtors%rowtype;
  v_lock_id uuid;
  v_buyer_bal bigint;
  v_seller_bal bigint;
  v_realtor_bal bigint;
  v_new_buyer_bal bigint;
  v_new_seller_bal bigint;
  v_new_realtor_bal bigint;
  v_buyer_name text;
  v_response jsonb;
begin
  if v_buyer is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_request_id is null then raise exception 'REQUEST_ID_REQUIRED'; end if;
  if p_listing_id is null then raise exception 'INVALID_PARAMS'; end if;

  select response into v_existing
  from public.wallet_economy_requests
  where user_id = v_buyer and request_id = p_request_id;
  if found then
    if v_existing->>'operation' <> 'realtor_buy_property' then raise exception 'REQUEST_ID_REUSED'; end if;
    return v_existing;
  end if;

  -- Lock listing atomically to prevent concurrent double-purchase.
  select * into v_listing
  from public.realtor_listings
  where id = p_listing_id
  for update;

  if not found or v_listing.status <> 'active' then
    raise exception 'LISTING_NOT_ACTIVE';
  end if;

  if v_buyer = v_listing.seller_id then
    raise exception 'CANNOT_BUY_OWN_PROPERTY';
  end if;
  if v_buyer = v_listing.realtor_id then
    raise exception 'REALTOR_CANNOT_BUY_OWN_LISTING';
  end if;

  -- Lock unit and confirm seller still owns it.
  select id, owner_id into v_unit
  from public.residential_units
  where id = v_listing.unit_id
  for update;
  if not found or v_unit.owner_id is distinct from v_listing.seller_id then
    update public.realtor_listings set status = 'cancelled' where id = p_listing_id;
    raise exception 'SELLER_NO_LONGER_OWNER';
  end if;

  -- Lock realtor record.
  select * into v_realtor
  from public.player_realtors
  where user_id = v_listing.realtor_id
  for update;
  if not found then
    raise exception 'REALTOR_NOT_FOUND';
  end if;

  -- Lock all 3 player wallets in deterministic sorted UUID order (deadlock-free).
  for v_lock_id in
    select distinct uid from unnest(array[v_buyer, v_listing.seller_id, v_listing.realtor_id]) as uid order by uid
  loop
    perform 1 from public.player_wallets where user_id = v_lock_id for update;
  end loop;

  select balance into v_buyer_bal from public.player_wallets where user_id = v_buyer;
  select balance into v_seller_bal from public.player_wallets where user_id = v_listing.seller_id;
  select balance into v_realtor_bal from public.player_wallets where user_id = v_listing.realtor_id;

  if v_buyer_bal is null or v_seller_bal is null or v_realtor_bal is null then
    raise exception 'WALLET_NOT_FOUND';
  end if;
  if v_buyer_bal < v_listing.sale_price then
    raise exception 'NOT_ENOUGH_CASH';
  end if;

  v_new_buyer_bal := v_buyer_bal - v_listing.sale_price;
  v_new_seller_bal := v_seller_bal + v_listing.sale_price;
  v_new_realtor_bal := v_realtor_bal + v_listing.commission_amount;

  update public.player_wallets set balance = v_new_buyer_bal, updated_at = now() where user_id = v_buyer;
  update public.player_wallets set balance = v_new_seller_bal, updated_at = now() where user_id = v_listing.seller_id;
  update public.player_wallets set balance = v_new_realtor_bal, updated_at = now() where user_id = v_listing.realtor_id;

  -- Transfer deed.
  update public.residential_units
  set owner_id = v_buyer
  where id = v_listing.unit_id;

  -- Close listing.
  update public.realtor_listings
  set status = 'sold', buyer_id = v_buyer, sold_at = now()
  where id = p_listing_id;

  -- Update realtor performance stats.
  update public.player_realtors
  set
    successful_deals = successful_deals + 1,
    total_sold_value = total_sold_value + v_listing.property_value,
    total_commission_earned = total_commission_earned + v_listing.commission_amount,
    updated_at = now()
  where user_id = v_listing.realtor_id;

  -- Immutable wallet transaction ledger entries for all 3 parties.
  insert into public.wallet_transactions (user_id, transaction_type, amount, balance_after, idempotency_key, reference_type, reference_id, metadata)
  values
    (v_buyer, 'property_purchase', -v_listing.sale_price, v_new_buyer_bal, p_request_id::text || ':buy', 'realtor_listing', p_listing_id::text,
      jsonb_build_object('unit_id', v_listing.unit_id, 'seller_id', v_listing.seller_id, 'realtor_id', v_listing.realtor_id, 'property_value', v_listing.property_value)),
    (v_listing.seller_id, 'property_sale', v_listing.sale_price, v_new_seller_bal, p_request_id::text || ':sell', 'realtor_listing', p_listing_id::text,
      jsonb_build_object('unit_id', v_listing.unit_id, 'buyer_id', v_buyer, 'realtor_id', v_listing.realtor_id, 'property_value', v_listing.property_value)),
    (v_listing.realtor_id, 'business_income', v_listing.commission_amount, v_new_realtor_bal, p_request_id::text || ':comm', 'realtor_commission', p_listing_id::text,
      jsonb_build_object('unit_id', v_listing.unit_id, 'buyer_id', v_buyer, 'seller_id', v_listing.seller_id, 'property_value', v_listing.property_value));

  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'game_logs') then
    select username into v_buyer_name from public.profiles where id = v_buyer;
    insert into public.game_logs (actor_user_id, actor_name, event_type, summary, metadata)
    values (
      v_buyer,
      coalesce(v_buyer_name, 'PLAYER'),
      'property_sale',
      format('بازیکن %s یک ملک را از طریق مشاور املاک به مبلغ %s دلار خریداری کرد (کمیسیون مشاور: %s دلار).', coalesce(v_buyer_name, 'PLAYER'), v_listing.sale_price, v_listing.commission_amount),
      jsonb_build_object('listing_id', p_listing_id, 'unit_id', v_listing.unit_id, 'realtor_id', v_listing.realtor_id, 'sale_price', v_listing.sale_price, 'commission', v_listing.commission_amount)
    );
  end if;

  v_response := jsonb_build_object(
    'success', true,
    'operation', 'realtor_buy_property',
    'listing_id', p_listing_id,
    'unit_id', v_listing.unit_id,
    'realtor_id', v_listing.realtor_id,
    'property_value', v_listing.property_value,
    'sale_price', v_listing.sale_price,
    'commission_amount', v_listing.commission_amount,
    'balance', v_new_buyer_bal
  );

  insert into public.wallet_economy_requests (user_id, request_id, operation, response)
  values (v_buyer, p_request_id, 'realtor_buy_property', v_response);

  return v_response;
end;
$function$;

revoke all on function public.buy_realtor_listing_wallet_v1(uuid, uuid) from public, anon;
grant execute on function public.buy_realtor_listing_wallet_v1(uuid, uuid) to authenticated;

-- ============================================================================
-- 8. RPC: Buyer Rates Realtor After Completed Deal (1..5 stars, once only)
-- ============================================================================
create or replace function public.rate_realtor_listing_v1(
  p_listing_id uuid,
  p_rating integer
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_listing public.realtor_listings%rowtype;
  v_realtor public.player_realtors%rowtype;
  v_avg numeric;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_rating is null or p_rating < 1 or p_rating > 5 then raise exception 'INVALID_RATING'; end if;

  select * into v_listing
  from public.realtor_listings
  where id = p_listing_id
  for update;

  if not found or v_listing.status <> 'sold' then
    raise exception 'DEAL_NOT_COMPLETED';
  end if;
  if v_listing.buyer_id is distinct from v_user then
    raise exception 'ONLY_BUYER_CAN_RATE';
  end if;
  if v_listing.buyer_rating is not null then
    raise exception 'ALREADY_RATED';
  end if;

  update public.realtor_listings
  set buyer_rating = p_rating::smallint
  where id = p_listing_id;

  update public.player_realtors
  set
    rating_sum = rating_sum + p_rating,
    rating_count = rating_count + 1,
    updated_at = now()
  where user_id = v_listing.realtor_id
  returning * into v_realtor;

  v_avg := case when v_realtor.rating_count > 0 then round((v_realtor.rating_sum / v_realtor.rating_count)::numeric, 1) else 0 end;

  return jsonb_build_object(
    'success', true,
    'listing_id', p_listing_id,
    'realtor_id', v_listing.realtor_id,
    'rating', p_rating,
    'rating_avg', v_avg,
    'rating_count', v_realtor.rating_count
  );
end;
$function$;

revoke all on function public.rate_realtor_listing_v1(uuid, integer) from public, anon;
grant execute on function public.rate_realtor_listing_v1(uuid, integer) to authenticated;
