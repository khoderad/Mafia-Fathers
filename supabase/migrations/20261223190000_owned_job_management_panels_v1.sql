-- Owned Job Management Panels & Gameplay Economy Rules - Nexora City
-- Supports:
--   - Max 2 jobs per player, max 1 government job, gov/illegal mutual exclusion
--   - 30-day arrest cooldown for government jobs + NC Coin clear (1 NC Coin = 1 remaining day)
--   - Gov job tasks (6h cooldown) + Bank/Municipality night closure (Tehran 19:00-06:00)
--   - Regular Store, Gun Shop, Car Dealership, Black Market (200-300% weapon pricing) inventories & employees
--   - Showcase pricing constraint: min = purchase cost, max = +20%
--   - Taxi company fleet: 10% price/day earnings, 72h service timer, 148h breakdown (2x repair + 6h recovery), 50% sell
--   - Player weapons (3 uses each; gun shop 2-3x risk, black market 1/3x risk)
--   - Arms dealer + Taxi owner in same family => -10% arrest risk
--   - Group bank heist invites in player_chat_messages (requires vehicle + weapon + >=2 other thieves in family)
--   - Drug smuggler 12h task cooldown
--   - P2P Mobile Banking transfer (0% fee inside family, 1% fee outside family, open at night)

-- 1. Safe column extensions on existing tables
alter table public.player_wallets
  add column if not exists nc_coins integer not null default 0 check (nc_coins >= 0);

alter table public.player_career_state
  add column if not exists last_arrested_at timestamptz;

alter table public.wallet_economy_requests drop constraint if exists wallet_economy_requests_operation_check;
alter table public.wallet_economy_requests add constraint wallet_economy_requests_operation_check check (
  operation = any (array[
    'property_purchase','property_sale','residential_rent','career_salary','passive_income','career_confirm',
    'complete_job_task','property_mutation','start_crime_operation','resolve_crime_operation','mutate_family_crew',
    'start_regular_job','resolve_regular_job','territory_action','family_battle_action','car_dealer_purchase',
    'car_dealer_sale','part_time_job_action','store_job_register','taxi_job_register','illegal_job_register',
    'realtor_job_register','realtor_list_property','realtor_buy_property',
    'owned_job_task','shop_wholesale_buy','shop_employee_pay','taxi_service_pay','taxi_withdraw','taxi_sell_car',
    'weapon_buy','p2p_transfer','clear_criminal_record'
  ]::text[])
);

-- 2. Job task cooldown & level progression tracker
create table if not exists public.player_job_task_state (
  user_id uuid not null references auth.users(id) on delete cascade,
  job_key text not null,
  level smallint not null default 1 check (level between 1 and 3),
  xp integer not null default 0 check (xp >= 0),
  tasks_completed integer not null default 0 check (tasks_completed >= 0),
  last_task_key text,
  last_task_at timestamptz,
  next_task_at timestamptz,
  primary key (user_id, job_key)
);

alter table public.player_job_task_state enable row level security;
revoke all on public.player_job_task_state from anon, authenticated;
grant select on public.player_job_task_state to authenticated;
drop policy if exists player_job_task_state_read on public.player_job_task_state;
create policy player_job_task_state_read on public.player_job_task_state
  for select to authenticated
  using (user_id = auth.uid() or public.is_city_admin());

-- 3. Store Employees (Regular Store)
create table if not exists public.store_employees (
  id uuid primary key default gen_random_uuid(),
  store_owner_id uuid not null references auth.users(id) on delete cascade,
  store_key text not null,
  employee_name text not null,
  role_title text not null default 'فروشنده',
  unpaid_wage bigint not null default 0 check (unpaid_wage >= 0),
  hired_at timestamptz not null default now(),
  status text not null default 'active' check (status in ('active', 'fired'))
);

create index if not exists store_employees_owner_idx on public.store_employees (store_owner_id, store_key, status);
alter table public.store_employees enable row level security;
revoke all on public.store_employees from anon, authenticated;
grant select on public.store_employees to authenticated;
drop policy if exists store_employees_read on public.store_employees;
create policy store_employees_read on public.store_employees
  for select to authenticated
  using (store_owner_id = auth.uid() or public.is_city_admin());

-- 4. Store / Gun Shop / Car Dealership / Black Market Showcase Inventory
create table if not exists public.shop_inventory (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  shop_type text not null check (shop_type in ('regular_store', 'gun_shop', 'car_dealer', 'black_market')),
  shop_ref text not null default 'default',
  item_key text not null,
  item_name text not null,
  category text not null default 'general',
  image_url text,
  purchase_price bigint not null check (purchase_price > 0),
  sale_price bigint not null check (sale_price >= purchase_price and sale_price <= ceil(purchase_price * 1.20)),
  stock_qty integer not null default 1 check (stock_qty >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, shop_type, shop_ref, item_key)
);

create index if not exists shop_inventory_owner_idx on public.shop_inventory (owner_id, shop_type);
alter table public.shop_inventory enable row level security;
revoke all on public.shop_inventory from anon, authenticated;
grant select on public.shop_inventory to authenticated;
drop policy if exists shop_inventory_read on public.shop_inventory;
create policy shop_inventory_read on public.shop_inventory
  for select to authenticated
  using (owner_id = auth.uid() or public.is_city_admin());

-- 5. Player Weapons (each weapon lasts 3 heists!)
create table if not exists public.player_weapons (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  weapon_key text not null,
  weapon_name text not null,
  weapon_kind text not null check (weapon_kind in ('cold', 'firearm')),
  source text not null check (source in ('gun_shop', 'black_market')),
  purchase_price bigint not null check (purchase_price > 0),
  uses_remaining smallint not null default 3 check (uses_remaining between 0 and 3),
  created_at timestamptz not null default now()
);

create index if not exists player_weapons_owner_idx on public.player_weapons (owner_id, uses_remaining desc);
alter table public.player_weapons enable row level security;
revoke all on public.player_weapons from anon, authenticated;
grant select on public.player_weapons to authenticated;
drop policy if exists player_weapons_read on public.player_weapons;
create policy player_weapons_read on public.player_weapons
  for select to authenticated
  using (owner_id = auth.uid() or public.is_city_admin());

-- 6. Taxi Company Managed Vehicles (maintenance 72h, breakdown 148h, 2x repair + 6h recovery, 10%/day income)
create table if not exists public.taxi_managed_vehicles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  vehicle_id uuid not null unique references public.player_vehicles(id) on delete cascade,
  vehicle_name text not null,
  vehicle_price bigint not null check (vehicle_price > 0),
  daily_income bigint not null check (daily_income >= 0),
  service_cost bigint not null check (service_cost > 0),
  pending_earnings bigint not null default 0 check (pending_earnings >= 0),
  total_earnings bigint not null default 0 check (total_earnings >= 0),
  last_service_paid_at timestamptz not null default now(),
  last_accrual_at timestamptz not null default now(),
  repair_ready_at timestamptz,
  is_active boolean not null default true,
  status text not null default 'active' check (status in ('active', 'broken', 'repairing', 'sold')),
  joined_at timestamptz not null default now()
);

create index if not exists taxi_managed_vehicles_owner_idx on public.taxi_managed_vehicles (owner_id, status);
alter table public.taxi_managed_vehicles enable row level security;
revoke all on public.taxi_managed_vehicles from anon, authenticated;
grant select on public.taxi_managed_vehicles to authenticated;
drop policy if exists taxi_managed_vehicles_read on public.taxi_managed_vehicles;
create policy taxi_managed_vehicles_read on public.taxi_managed_vehicles
  for select to authenticated
  using (owner_id = auth.uid() or public.is_city_admin());

-- 7. Group Bank Heists
create table if not exists public.group_heists (
  id uuid primary key default gen_random_uuid(),
  leader_id uuid not null references auth.users(id) on delete cascade,
  family_id uuid not null,
  heist_type text not null default 'bank_heist',
  status text not null default 'recruiting' check (status in ('recruiting', 'completed', 'failed', 'cancelled')),
  participants jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

alter table public.group_heists enable row level security;
revoke all on public.group_heists from anon, authenticated;
grant select on public.group_heists to authenticated;
drop policy if exists group_heists_read on public.group_heists;
create policy group_heists_read on public.group_heists
  for select to authenticated
  using (
    leader_id = auth.uid()
    or exists (
      select 1 from public.family_memberships fm
      where fm.user_id = auth.uid() and fm.family_id = group_heists.family_id
    )
    or public.is_city_admin()
  );

-- Helper: Check if Tehran is currently night (19:00 - 06:00)
create or replace function public.is_nexora_night()
returns boolean
language sql
stable
as $function$
  select (extract(hour from (now() at time zone 'Asia/Tehran')) >= 19
       or extract(hour from (now() at time zone 'Asia/Tehran')) < 6);
$function$;

-- Helper: Clear criminal record using NC Coins (1 NC Coin = 1 remaining day of 30-day arrest lock)
create or replace function public.clear_criminal_record_nc_v1(p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_wallet public.player_wallets%rowtype;
  v_career public.player_career_state%rowtype;
  v_days_left integer := 0;
  v_cost integer := 0;
  v_new_nc integer := 0;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_career from public.player_career_state where user_id = v_user for update;
  if not found or not coalesce(v_career.criminal_record, false) then
    return jsonb_build_object('success', true, 'cost', 0, 'cleared', true);
  end if;

  if v_career.last_arrested_at is not null then
    v_days_left := greatest(1, ceil(extract(epoch from ((v_career.last_arrested_at + interval '30 days') - now())) / 86400.0)::integer);
  else
    v_days_left := 30;
  end if;
  v_cost := v_days_left;

  select * into v_wallet from public.player_wallets where user_id = v_user for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;
  if coalesce(v_wallet.nc_coins, 0) < v_cost then
    raise exception 'NOT_ENOUGH_NC_COINS';
  end if;

  v_new_nc := v_wallet.nc_coins - v_cost;
  update public.player_wallets set nc_coins = v_new_nc, updated_at = now() where user_id = v_user;
  update public.player_career_state set criminal_record = false, last_arrested_at = null, updated_at = now() where user_id = v_user;

  return jsonb_build_object('success', true, 'cost', v_cost, 'nc_coins', v_new_nc, 'cleared', true);
end;
$function$;
revoke all on function public.clear_criminal_record_nc_v1(uuid) from public, anon;
grant execute on function public.clear_criminal_record_nc_v1(uuid) to authenticated;

-- RPC: Complete owned job task (6h cooldown for gov/thief/arms, 12h cooldown for drug_smuggler)
create or replace function public.complete_owned_job_task_v1(
  p_job_key text,
  p_task_key text,
  p_reward bigint,
  p_risk_percent integer,
  p_request_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_state public.player_job_task_state%rowtype;
  v_wallet public.player_wallets%rowtype;
  v_cooldown interval;
  v_new_bal bigint;
  v_xp integer;
  v_lvl smallint;
  v_final_risk numeric;
  v_weapon public.player_weapons%rowtype;
  v_has_taxi_family boolean := false;
  v_arrested boolean := false;
  v_roll numeric;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_reward < 0 or p_reward > 50000 then raise exception 'INVALID_REWARD'; end if;

  -- Bank & Municipality are closed during night hours (Tehran 19:00-06:00).
  if p_job_key in ('bank', 'municipal') and public.is_nexora_night() then
    raise exception 'CLOSED_AT_NIGHT';
  end if;

  v_cooldown := case when p_job_key = 'drug_smuggler' then interval '12 hours' else interval '6 hours' end;

  insert into public.player_job_task_state (user_id, job_key) values (v_user, p_job_key)
  on conflict (user_id, job_key) do nothing;

  select * into v_state from public.player_job_task_state
  where user_id = v_user and job_key = p_job_key for update;

  if v_state.next_task_at is not null and v_state.next_task_at > now() then
    raise exception 'TASK_COOLDOWN_ACTIVE';
  end if;

  v_final_risk := greatest(0, least(95, coalesce(p_risk_percent, 0)));

  -- Thief / Arms weapon durability & risk modifier + family taxi synergy
  if p_job_key in ('thief', 'arms_dealer', 'drug_smuggler') then
    if p_job_key = 'thief' then
      select * into v_weapon from public.player_weapons
      where owner_id = v_user and uses_remaining > 0
      order by case when source = 'black_market' then 0 else 1 end, created_at desc
      limit 1 for update;

      if found then
        if v_weapon.source = 'black_market' then
          v_final_risk := v_final_risk / 3.0;
        else
          v_final_risk := least(95, v_final_risk * 2.5);
        end if;
        update public.player_weapons set uses_remaining = uses_remaining - 1 where id = v_weapon.id;
      end if;
    end if;

    -- Family synergy: Arms dealer in a family with a taxi company owner => -10% arrest risk
    if p_job_key = 'arms_dealer' then
      select exists (
        select 1 from public.family_memberships fm1
        join public.family_memberships fm2 on fm2.family_id = fm1.family_id and fm2.user_id <> fm1.user_id
        join public.player_taxi_companies tc on tc.user_id = fm2.user_id and tc.status = 'active'
        where fm1.user_id = v_user
      ) into v_has_taxi_family;
      if v_has_taxi_family then
        v_final_risk := greatest(0, v_final_risk - 10);
      end if;
    end if;

    if v_final_risk > 0 then
      v_roll := random() * 100.0;
      v_arrested := v_roll < v_final_risk;
    end if;
  end if;

  if v_arrested then
    update public.player_career_state
    set criminal_record = true,
        last_arrested_at = now(),
        career_id = case when career_id in ('hospital','police','municipal','bank') then null else career_id end,
        updated_at = now()
    where user_id = v_user;

    update public.player_job_task_state
    set last_task_key = p_task_key, last_task_at = now(), next_task_at = now() + v_cooldown
    where user_id = v_user and job_key = p_job_key;

    return jsonb_build_object(
      'success', true,
      'arrested', true,
      'reward', 0,
      'risk_applied', round(v_final_risk, 1),
      'next_task_at', now() + v_cooldown
    );
  end if;

  select * into v_wallet from public.player_wallets where user_id = v_user for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;
  v_new_bal := v_wallet.balance + p_reward;
  update public.player_wallets set balance = v_new_bal, updated_at = now() where user_id = v_user;

  v_xp := v_state.xp + 25;
  v_lvl := case when v_xp >= 200 then 3 when v_xp >= 100 then 2 else 1 end;

  update public.player_job_task_state
  set xp = v_xp,
      level = greatest(v_state.level, v_lvl),
      tasks_completed = v_state.tasks_completed + 1,
      last_task_key = p_task_key,
      last_task_at = now(),
      next_task_at = now() + v_cooldown
  where user_id = v_user and job_key = p_job_key;

  insert into public.wallet_transactions (user_id, transaction_type, amount, balance_after, idempotency_key, reference_type, reference_id, metadata)
  values (v_user, 'job_task_reward', p_reward, v_new_bal, p_request_id::text, 'owned_job_task', p_job_key,
    jsonb_build_object('task_key', p_task_key, 'level', v_lvl));

  return jsonb_build_object(
    'success', true,
    'arrested', false,
    'reward', p_reward,
    'balance', v_new_bal,
    'level', greatest(v_state.level, v_lvl),
    'xp', v_xp,
    'risk_applied', round(v_final_risk, 1),
    'next_task_at', now() + v_cooldown
  );
end;
$function$;
revoke all on function public.complete_owned_job_task_v1(text, text, bigint, integer, uuid) from public, anon;
grant execute on function public.complete_owned_job_task_v1(text, text, bigint, integer, uuid) to authenticated;

-- RPC: Shop / Gun Shop / Car Dealer / Black Market wholesale buy
create or replace function public.shop_buy_wholesale_v1(
  p_shop_type text,
  p_shop_ref text,
  p_item_key text,
  p_item_name text,
  p_category text,
  p_unit_cost bigint,
  p_qty integer,
  p_request_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_total bigint;
  v_wallet public.player_wallets%rowtype;
  v_new_bal bigint;
  v_has_license boolean := false;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_qty < 1 or p_qty > 50 then raise exception 'INVALID_QTY'; end if;
  if p_unit_cost <= 0 then raise exception 'INVALID_PRICE'; end if;

  -- Buying a car requires a valid driving license.
  if p_shop_type = 'car_dealer' then
    if exists (select 1 from information_schema.tables where table_schema='public' and table_name='player_certificates') then
      select exists (
        select 1 from public.player_certificates c
        where c.user_id = v_user and c.is_valid = true
          and (lower(coalesce(c.certificate_name,'')) like '%driv%' or coalesce(c.certificate_name,'') like '%رانندگی%' or coalesce(c.certificate_name,'') like '%گواهینامه%')
      ) into v_has_license;
      if not v_has_license then raise exception 'DRIVING_LICENSE_REQUIRED'; end if;
    end if;
  end if;

  v_total := p_unit_cost * p_qty;
  select * into v_wallet from public.player_wallets where user_id = v_user for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;
  if v_wallet.balance < v_total then raise exception 'NOT_ENOUGH_CASH'; end if;

  v_new_bal := v_wallet.balance - v_total;
  update public.player_wallets set balance = v_new_bal, updated_at = now() where user_id = v_user;

  insert into public.shop_inventory (owner_id, shop_type, shop_ref, item_key, item_name, category, purchase_price, sale_price, stock_qty)
  values (v_user, p_shop_type, coalesce(p_shop_ref, 'default'), p_item_key, p_item_name, coalesce(p_category,'general'), p_unit_cost, p_unit_cost, p_qty)
  on conflict (owner_id, shop_type, shop_ref, item_key) do update
    set stock_qty = public.shop_inventory.stock_qty + excluded.stock_qty,
        updated_at = now();

  insert into public.wallet_transactions (user_id, transaction_type, amount, balance_after, idempotency_key, reference_type, reference_id, metadata)
  values (v_user, case when p_shop_type='car_dealer' then 'car_dealer_stock_purchase' else 'business_purchase' end, -v_total, v_new_bal, p_request_id::text, p_shop_type, p_item_key,
    jsonb_build_object('qty', p_qty, 'unit_cost', p_unit_cost, 'item_name', p_item_name));

  return jsonb_build_object('success', true, 'total_cost', v_total, 'balance', v_new_bal);
end;
$function$;
revoke all on function public.shop_buy_wholesale_v1(text, text, text, text, text, bigint, integer, uuid) from public, anon;
grant execute on function public.shop_buy_wholesale_v1(text, text, text, text, text, bigint, integer, uuid) to authenticated;

-- RPC: Update showcase item sale price (strictly 100%..120% of purchase price)
create or replace function public.shop_update_price_v1(p_item_id uuid, p_new_price bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_item public.shop_inventory%rowtype;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_item from public.shop_inventory where id = p_item_id for update;
  if not found or v_item.owner_id is distinct from v_user then raise exception 'ITEM_NOT_FOUND'; end if;
  if p_new_price < v_item.purchase_price or p_new_price > ceil(v_item.purchase_price * 1.20) then
    raise exception 'PRICE_OUT_OF_RANGE';
  end if;
  update public.shop_inventory set sale_price = p_new_price, updated_at = now() where id = p_item_id;
  return jsonb_build_object('success', true, 'id', p_item_id, 'sale_price', p_new_price);
end;
$function$;
revoke all on function public.shop_update_price_v1(uuid, bigint) from public, anon;
grant execute on function public.shop_update_price_v1(uuid, bigint) to authenticated;

-- RPC: Remove showcase item
create or replace function public.shop_remove_item_v1(p_item_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  delete from public.shop_inventory where id = p_item_id and owner_id = auth.uid();
  return jsonb_build_object('success', true);
end;
$function$;
revoke all on function public.shop_remove_item_v1(uuid) from public, anon;
grant execute on function public.shop_remove_item_v1(uuid) to authenticated;

-- RPC: Pay or fire regular store employee
create or replace function public.store_employee_action_v1(p_employee_id uuid, p_action text, p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_emp public.store_employees%rowtype;
  v_wallet public.player_wallets%rowtype;
  v_new_bal bigint;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_emp from public.store_employees where id = p_employee_id for update;
  if not found or v_emp.store_owner_id is distinct from v_user then raise exception 'EMPLOYEE_NOT_FOUND'; end if;

  if p_action = 'fire' then
    update public.store_employees set status = 'fired' where id = p_employee_id;
    return jsonb_build_object('success', true, 'action', 'fire');
  elsif p_action = 'pay' then
    if v_emp.unpaid_wage <= 0 then return jsonb_build_object('success', true, 'action', 'pay', 'paid', 0); end if;
    select * into v_wallet from public.player_wallets where user_id = v_user for update;
    if not found or v_wallet.balance < v_emp.unpaid_wage then raise exception 'NOT_ENOUGH_CASH'; end if;
    v_new_bal := v_wallet.balance - v_emp.unpaid_wage;
    update public.player_wallets set balance = v_new_bal, updated_at = now() where user_id = v_user;
    update public.store_employees set unpaid_wage = 0 where id = p_employee_id;
    insert into public.wallet_transactions (user_id, transaction_type, amount, balance_after, idempotency_key, reference_type, reference_id)
    values (v_user, 'business_purchase', -v_emp.unpaid_wage, v_new_bal, p_request_id::text, 'employee_wage', p_employee_id::text);
    return jsonb_build_object('success', true, 'action', 'pay', 'paid', v_emp.unpaid_wage, 'balance', v_new_bal);
  end if;
  raise exception 'INVALID_ACTION';
end;
$function$;
revoke all on function public.store_employee_action_v1(uuid, text, uuid) from public, anon;
grant execute on function public.store_employee_action_v1(uuid, text, uuid) to authenticated;

-- RPC: Buy player weapon (gun_shop or black_market; 3 heist uses!)
create or replace function public.buy_player_weapon_v1(
  p_weapon_key text,
  p_weapon_name text,
  p_weapon_kind text,
  p_source text,
  p_price bigint,
  p_request_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_wallet public.player_wallets%rowtype;
  v_new_bal bigint;
  v_w public.player_weapons%rowtype;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_source not in ('gun_shop', 'black_market') then raise exception 'INVALID_SOURCE'; end if;
  if p_price <= 0 then raise exception 'INVALID_PRICE'; end if;
  select * into v_wallet from public.player_wallets where user_id = v_user for update;
  if not found or v_wallet.balance < p_price then raise exception 'NOT_ENOUGH_CASH'; end if;

  v_new_bal := v_wallet.balance - p_price;
  update public.player_wallets set balance = v_new_bal, updated_at = now() where user_id = v_user;

  insert into public.player_weapons (owner_id, weapon_key, weapon_name, weapon_kind, source, purchase_price, uses_remaining)
  values (v_user, p_weapon_key, p_weapon_name, p_weapon_kind, p_source, p_price, 3)
  returning * into v_w;

  insert into public.wallet_transactions (user_id, transaction_type, amount, balance_after, idempotency_key, reference_type, reference_id)
  values (v_user, 'business_purchase', -p_price, v_new_bal, p_request_id::text, p_source, v_w.id::text);

  return jsonb_build_object('success', true, 'weapon_id', v_w.id, 'uses_remaining', 3, 'balance', v_new_bal);
end;
$function$;
revoke all on function public.buy_player_weapon_v1(text, text, text, text, bigint, uuid) from public, anon;
grant execute on function public.buy_player_weapon_v1(text, text, text, text, bigint, uuid) to authenticated;

-- RPC: Taxi managed fleet operations
create or replace function public.taxi_add_vehicle_v1(p_vehicle_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_v record;
  v_price bigint;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  select id, owner_id, make_model, base_price into v_v
  from public.player_vehicles where id = p_vehicle_id;
  if not found or v_v.owner_id is distinct from v_user then raise exception 'VEHICLE_NOT_OWNED'; end if;
  v_price := greatest(5000, coalesce(v_v.base_price, 10000));
  insert into public.taxi_managed_vehicles (owner_id, vehicle_id, vehicle_name, vehicle_price, daily_income, service_cost)
  values (v_user, p_vehicle_id, coalesce(v_v.make_model, 'Vehicle'), v_price, round(v_price * 0.10), greatest(150, round(v_price * 0.02)))
  on conflict (vehicle_id) do nothing;
  return jsonb_build_object('success', true);
end;
$function$;
revoke all on function public.taxi_add_vehicle_v1(uuid) from public, anon;
grant execute on function public.taxi_add_vehicle_v1(uuid) to authenticated;

create or replace function public.taxi_service_payment_v1(p_taxi_vehicle_id uuid, p_pay_all boolean, p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_wallet public.player_wallets%rowtype;
  v_row public.taxi_managed_vehicles%rowtype;
  v_cost bigint := 0;
  v_total bigint := 0;
  v_new_bal bigint;
  v_hours numeric;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  for v_row in
    select * from public.taxi_managed_vehicles
    where owner_id = v_user and status <> 'sold' and (p_pay_all or id = p_taxi_vehicle_id)
    for update
  loop
    v_hours := extract(epoch from (now() - v_row.last_service_paid_at)) / 3600.0;
    if v_hours >= 148 or v_row.status = 'broken' then
      v_cost := v_row.service_cost * 2;
      v_total := v_total + v_cost;
      update public.taxi_managed_vehicles
      set status = 'repairing', is_active = false, repair_ready_at = now() + interval '6 hours', last_service_paid_at = now()
      where id = v_row.id;
    elsif v_hours >= 72 then
      v_cost := v_row.service_cost;
      v_total := v_total + v_cost;
      update public.taxi_managed_vehicles
      set status = 'active', last_service_paid_at = now()
      where id = v_row.id;
    end if;
  end loop;

  if v_total <= 0 then return jsonb_build_object('success', true, 'paid', 0); end if;

  select * into v_wallet from public.player_wallets where user_id = v_user for update;
  if not found or v_wallet.balance < v_total then raise exception 'NOT_ENOUGH_CASH'; end if;
  v_new_bal := v_wallet.balance - v_total;
  update public.player_wallets set balance = v_new_bal, updated_at = now() where user_id = v_user;
  insert into public.wallet_transactions (user_id, transaction_type, amount, balance_after, idempotency_key, reference_type, reference_id)
  values (v_user, 'taxi_expense', -v_total, v_new_bal, p_request_id::text, 'taxi_service', coalesce(p_taxi_vehicle_id::text, 'all'));
  return jsonb_build_object('success', true, 'paid', v_total, 'balance', v_new_bal);
end;
$function$;
revoke all on function public.taxi_service_payment_v1(uuid, boolean, uuid) from public, anon;
grant execute on function public.taxi_service_payment_v1(uuid, boolean, uuid) to authenticated;

create or replace function public.taxi_sell_vehicle_v1(p_taxi_vehicle_id uuid, p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_row public.taxi_managed_vehicles%rowtype;
  v_payout bigint;
  v_wallet public.player_wallets%rowtype;
  v_new_bal bigint;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_row from public.taxi_managed_vehicles where id = p_taxi_vehicle_id for update;
  if not found or v_row.owner_id is distinct from v_user or v_row.status = 'sold' then raise exception 'VEHICLE_NOT_FOUND'; end if;
  v_payout := round(v_row.vehicle_price * 0.50);
  select * into v_wallet from public.player_wallets where user_id = v_user for update;
  v_new_bal := v_wallet.balance + v_payout;
  update public.player_wallets set balance = v_new_bal, updated_at = now() where user_id = v_user;
  update public.taxi_managed_vehicles set status = 'sold', is_active = false where id = p_taxi_vehicle_id;
  delete from public.player_vehicles where id = v_row.vehicle_id and owner_id = v_user;
  insert into public.wallet_transactions (user_id, transaction_type, amount, balance_after, idempotency_key, reference_type, reference_id)
  values (v_user, 'property_sale', v_payout, v_new_bal, p_request_id::text, 'taxi_sell_50pct', p_taxi_vehicle_id::text);
  return jsonb_build_object('success', true, 'payout', v_payout, 'balance', v_new_bal);
end;
$function$;
revoke all on function public.taxi_sell_vehicle_v1(uuid, uuid) from public, anon;
grant execute on function public.taxi_sell_vehicle_v1(uuid, uuid) to authenticated;

-- RPC: Mobile Banking P2P transfer (0% fee inside same family, 1% outside family, ALWAYS open at night!)
create or replace function public.p2p_mobile_transfer_v1(
  p_recipient_username text,
  p_amount bigint,
  p_request_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_sender uuid := auth.uid();
  v_recipient uuid;
  v_same_family boolean := false;
  v_fee bigint := 0;
  v_debit bigint := 0;
  v_lock_id uuid;
  v_sender_bal bigint;
  v_recip_bal bigint;
begin
  if v_sender is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'INVALID_AMOUNT'; end if;

  select id into v_recipient from public.profiles where lower(username) = lower(trim(p_recipient_username)) limit 1;
  if v_recipient is null then raise exception 'RECIPIENT_NOT_FOUND'; end if;
  if v_recipient = v_sender then raise exception 'CANNOT_TRANSFER_TO_SELF'; end if;

  select exists (
    select 1 from public.family_memberships a
    join public.family_memberships b on b.family_id = a.family_id
    where a.user_id = v_sender and b.user_id = v_recipient
  ) into v_same_family;

  v_fee := case when v_same_family then 0 else greatest(1, ceil(p_amount * 0.01)::bigint) end;
  v_debit := p_amount + v_fee;

  for v_lock_id in
    select uid from unnest(array[v_sender, v_recipient]) as uid order by uid
  loop
    perform 1 from public.player_wallets where user_id = v_lock_id for update;
  end loop;

  select balance into v_sender_bal from public.player_wallets where user_id = v_sender;
  select balance into v_recip_bal from public.player_wallets where user_id = v_recipient;
  if v_sender_bal < v_debit then raise exception 'NOT_ENOUGH_CASH'; end if;

  update public.player_wallets set balance = v_sender_bal - v_debit, updated_at = now() where user_id = v_sender;
  update public.player_wallets set balance = v_recip_bal + p_amount, updated_at = now() where user_id = v_recipient;

  insert into public.wallet_transactions (user_id, transaction_type, amount, balance_after, idempotency_key, reference_type, reference_id, metadata)
  values
    (v_sender, 'adjustment', -v_debit, v_sender_bal - v_debit, p_request_id::text || ':out', 'p2p_mobile', v_recipient::text, jsonb_build_object('amount', p_amount, 'fee', v_fee, 'same_family', v_same_family)),
    (v_recipient, 'adjustment', p_amount, v_recip_bal + p_amount, p_request_id::text || ':in', 'p2p_mobile', v_sender::text, jsonb_build_object('amount', p_amount, 'fee', 0, 'same_family', v_same_family));

  return jsonb_build_object('success', true, 'amount', p_amount, 'fee', v_fee, 'same_family', v_same_family, 'balance', v_sender_bal - v_debit);
end;
$function$;
revoke all on function public.p2p_mobile_transfer_v1(text, bigint, uuid) from public, anon;
grant execute on function public.p2p_mobile_transfer_v1(text, bigint, uuid) to authenticated;

-- RPC: Start Group Bank Heist & broadcast invite into Family Chat
create or replace function public.start_group_bank_heist_v1(p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_family_id uuid;
  v_has_car boolean := false;
  v_has_weapon boolean := false;
  v_other_thieves integer := 0;
  v_heist public.group_heists%rowtype;
  v_username text;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;

  select family_id into v_family_id from public.family_memberships where user_id = v_user limit 1;
  if v_family_id is null then raise exception 'FAMILY_REQUIRED'; end if;

  select exists (select 1 from public.player_vehicles where owner_id = v_user) into v_has_car;
  if not v_has_car then raise exception 'VEHICLE_REQUIRED'; end if;

  select exists (select 1 from public.player_weapons where owner_id = v_user and uses_remaining > 0) into v_has_weapon;
  if not v_has_weapon then raise exception 'WEAPON_REQUIRED'; end if;

  select count(*) into v_other_thieves
  from public.family_memberships fm
  join public.player_illegal_jobs ij on ij.user_id = fm.user_id and ij.job_type = 'thief' and ij.status = 'active'
  where fm.family_id = v_family_id and fm.user_id <> v_user;

  if v_other_thieves < 2 then raise exception 'NEED_TWO_FAMILY_THIEVES'; end if;

  insert into public.group_heists (leader_id, family_id, participants)
  values (v_user, v_family_id, jsonb_build_array(v_user))
  returning * into v_heist;

  select username into v_username from public.profiles where id = v_user;
  insert into public.player_chat_messages (sender_id, channel, family_id, body)
  values (v_user, 'family', v_family_id, format('🚨 پیشنهاد سرقت گروهی از بانک توسط %s! برای پذیرش وارد پنل شغل ← سارق شوید.', coalesce(v_username, 'PLAYER')));

  return jsonb_build_object('success', true, 'heist_id', v_heist.id);
end;
$function$;
revoke all on function public.start_group_bank_heist_v1(uuid) from public, anon;
grant execute on function public.start_group_bank_heist_v1(uuid) to authenticated;

-- RPC: Toggle Taxi Managed Vehicle Active / Inactive
create or replace function public.taxi_toggle_vehicle_v1(p_taxi_vehicle_id uuid, p_is_active boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_row public.taxi_managed_vehicles%rowtype;
  v_hours numeric;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_row from public.taxi_managed_vehicles where id = p_taxi_vehicle_id for update;
  if not found or v_row.owner_id is distinct from v_user or v_row.status = 'sold' then
    raise exception 'VEHICLE_NOT_FOUND';
  end if;

  -- Complete repair if 6h recovery elapsed
  if v_row.status = 'repairing' and v_row.repair_ready_at is not null and v_row.repair_ready_at <= now() then
    v_row.status := 'active';
    update public.taxi_managed_vehicles set status = 'active', repair_ready_at = null where id = v_row.id;
  end if;

  v_hours := extract(epoch from (now() - v_row.last_service_paid_at)) / 3600.0;
  if p_is_active and (v_hours >= 148 or v_row.status = 'broken') then
    update public.taxi_managed_vehicles set status = 'broken', is_active = false where id = v_row.id;
    raise exception 'VEHICLE_BROKEN_REPAIR_REQUIRED';
  end if;
  if p_is_active and v_row.status = 'repairing' then
    raise exception 'VEHICLE_REPAIRING';
  end if;

  update public.taxi_managed_vehicles
  set is_active = coalesce(p_is_active, false),
      last_accrual_at = case when p_is_active then now() else last_accrual_at end
  where id = v_row.id;

  return jsonb_build_object('success', true, 'id', v_row.id, 'is_active', coalesce(p_is_active, false), 'status', v_row.status);
end;
$function$;
revoke all on function public.taxi_toggle_vehicle_v1(uuid, boolean) from public, anon;
grant execute on function public.taxi_toggle_vehicle_v1(uuid, boolean) to authenticated;

-- RPC: Accrue & Withdraw Taxi Company Earnings (10% vehicle price / day)
create or replace function public.taxi_withdraw_earnings_v1(p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_row public.taxi_managed_vehicles%rowtype;
  v_wallet public.player_wallets%rowtype;
  v_hours_unpaid numeric;
  v_hours_accrue numeric;
  v_earned bigint;
  v_total_withdraw bigint := 0;
  v_new_bal bigint;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;

  for v_row in
    select * from public.taxi_managed_vehicles
    where owner_id = v_user and status <> 'sold'
    for update
  loop
    if v_row.status = 'repairing' and v_row.repair_ready_at is not null and v_row.repair_ready_at <= now() then
      update public.taxi_managed_vehicles
      set status = 'active', is_active = true, repair_ready_at = null, last_accrual_at = now()
      where id = v_row.id;
      v_row.status := 'active';
      v_row.is_active := true;
    end if;

    v_hours_unpaid := extract(epoch from (now() - v_row.last_service_paid_at)) / 3600.0;
    if v_hours_unpaid >= 148 then
      update public.taxi_managed_vehicles set status = 'broken', is_active = false where id = v_row.id;
      v_row.status := 'broken';
      v_row.is_active := false;
    end if;

    v_earned := 0;
    if v_row.is_active and v_row.status = 'active' then
      v_hours_accrue := greatest(0, extract(epoch from (now() - v_row.last_accrual_at)) / 3600.0);
      v_earned := floor((v_row.daily_income * v_hours_accrue) / 24.0)::bigint;
    end if;

    v_total_withdraw := v_total_withdraw + coalesce(v_row.pending_earnings, 0) + v_earned;

    update public.taxi_managed_vehicles
    set pending_earnings = 0,
        total_earnings = total_earnings + coalesce(v_row.pending_earnings, 0) + v_earned,
        last_accrual_at = now()
    where id = v_row.id;
  end loop;

  if v_total_withdraw <= 0 then
    return jsonb_build_object('success', true, 'withdrawn', 0);
  end if;

  select * into v_wallet from public.player_wallets where user_id = v_user for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;
  v_new_bal := v_wallet.balance + v_total_withdraw;
  update public.player_wallets set balance = v_new_bal, updated_at = now() where user_id = v_user;

  insert into public.wallet_transactions (user_id, transaction_type, amount, balance_after, idempotency_key, reference_type, reference_id)
  values (v_user, 'business_income', v_total_withdraw, v_new_bal, p_request_id::text, 'taxi_withdraw', v_user::text);

  return jsonb_build_object('success', true, 'withdrawn', v_total_withdraw, 'balance', v_new_bal);
end;
$function$;
revoke all on function public.taxi_withdraw_earnings_v1(uuid) from public, anon;
grant execute on function public.taxi_withdraw_earnings_v1(uuid) to authenticated;

-- RPC: Join Group Bank Heist (resolves automatically once leader + 2 thieves join)
create or replace function public.join_group_bank_heist_v1(p_heist_id uuid, p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_heist public.group_heists%rowtype;
  v_participants jsonb;
  v_member_count integer;
  v_uid_text text;
  v_uid uuid;
  v_arrested boolean := false;
  v_risk numeric := 70;
  v_reward bigint := 20000;
  v_has_bm boolean := false;
  v_bal bigint;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_heist from public.group_heists where id = p_heist_id for update;
  if not found or v_heist.status <> 'recruiting' then raise exception 'HEIST_NOT_ACTIVE'; end if;

  if not exists (select 1 from public.family_memberships where user_id = v_user and family_id = v_heist.family_id) then
    raise exception 'FAMILY_REQUIRED';
  end if;
  if not exists (select 1 from public.player_illegal_jobs where user_id = v_user and job_type = 'thief' and status = 'active') then
    raise exception 'THIEF_JOB_REQUIRED';
  end if;

  v_participants := coalesce(v_heist.participants, '[]'::jsonb);
  if not (v_participants @> jsonb_build_array(v_user::text)) then
    v_participants := v_participants || jsonb_build_array(v_user::text);
  end if;
  v_member_count := jsonb_array_length(v_participants);

  if v_member_count < 3 then
    update public.group_heists set participants = v_participants where id = p_heist_id;
    return jsonb_build_object('success', true, 'status', 'recruiting', 'count', v_member_count);
  end if;

  -- Check if leader carries a black market weapon to reduce risk
  select exists (
    select 1 from public.player_weapons
    where owner_id = v_heist.leader_id and source = 'black_market' and uses_remaining > 0
  ) into v_has_bm;
  if v_has_bm then
    v_risk := v_risk / 3.0;
  end if;

  v_arrested := (random() * 100.0) < v_risk;

  for v_uid_text in select jsonb_array_elements_text(v_participants)
  loop
    v_uid := v_uid_text::uuid;
    -- Consume 1 weapon charge if available
    update public.player_weapons set uses_remaining = uses_remaining - 1
    where id = (
      select id from public.player_weapons
      where owner_id = v_uid and uses_remaining > 0
      order by case when source = 'black_market' then 0 else 1 end, created_at desc
      limit 1
    );

    if v_arrested then
      update public.player_career_state
      set criminal_record = true,
          last_arrested_at = now(),
          career_id = case when career_id in ('hospital','police','municipal','bank') then null else career_id end,
          updated_at = now()
      where user_id = v_uid;
    else
      select balance into v_bal from public.player_wallets where user_id = v_uid for update;
      if found then
        update public.player_wallets set balance = v_bal + v_reward, updated_at = now() where user_id = v_uid;
        insert into public.wallet_transactions (user_id, transaction_type, amount, balance_after, idempotency_key, reference_type, reference_id)
        values (v_uid, 'job_task_reward', v_reward, v_bal + v_reward, p_request_id::text || ':' || v_uid_text, 'group_bank_heist', p_heist_id::text);
      end if;
    end if;
  end loop;

  update public.group_heists
  set participants = v_participants,
      status = case when v_arrested then 'failed' else 'completed' end,
      resolved_at = now()
  where id = p_heist_id;

  return jsonb_build_object('success', true, 'status', case when v_arrested then 'failed' else 'completed' end, 'arrested', v_arrested, 'reward', case when v_arrested then 0 else v_reward end, 'count', v_member_count);
end;
$function$;
revoke all on function public.join_group_bank_heist_v1(uuid, uuid) from public, anon;
grant execute on function public.join_group_bank_heist_v1(uuid, uuid) to authenticated;

