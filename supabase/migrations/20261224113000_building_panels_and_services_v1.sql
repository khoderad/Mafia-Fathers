-- City Building Panels Integration - Nexora City
-- Connects 3D map buildings to live panels:
--   - Bank (deposit cash->bank, withdraw bank->cash, 10%/20%/30%/40% timed investments, transfer by 6-digit account w/ inquiry)
--   - Municipality (active licenses + $1,000 renew, university degrees: nursing/officer/management w/ 24h timer -> player_degrees)
--   - Police (driving licenses lvl 1/2/3 w/ 6h/24h/48h timers -> player_certificates, criminal record timer)
--   - Taxi Directory (ranked by revenue & vehicle count + active taxis count)
--   - Shop Hub (mobile -> player_mobile_items -> Management, jewelry -> player_jewelry_items -> Safe, car_dealer -> player_vehicles -> Parking, realtor listings)

-- 1. Bank balance & timed investments
alter table public.player_wallets
  add column if not exists bank_account_balance bigint not null default 0 check (bank_account_balance >= 0);

create table if not exists public.bank_investments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  principal_amount bigint not null check (principal_amount > 0),
  rate_percent integer not null check (rate_percent in (10, 20, 30, 40)),
  duration_days integer not null check (duration_days in (7, 14, 21, 28)),
  profit_amount bigint not null check (profit_amount >= 0),
  started_at timestamptz not null default now(),
  matures_at timestamptz not null,
  status text not null default 'active' check (status in ('active', 'claimed'))
);
create index if not exists bank_investments_user_idx on public.bank_investments (user_id, status, matures_at);
alter table public.bank_investments enable row level security;
revoke all on public.bank_investments from anon, authenticated;
grant select on public.bank_investments to authenticated;
drop policy if exists bank_investments_read on public.bank_investments;
create policy bank_investments_read on public.bank_investments
  for select to authenticated using (user_id = auth.uid() or public.is_city_admin());

-- 2. Degree enrollments (Municipality -> player_degrees)
create table if not exists public.player_degree_enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  degree_code text not null check (degree_code in ('nursing', 'officer', 'management')),
  fee_paid bigint not null check (fee_paid > 0),
  started_at timestamptz not null default now(),
  completes_at timestamptz not null,
  status text not null default 'in_progress' check (status in ('in_progress', 'claimed'))
);
alter table public.player_degree_enrollments enable row level security;
revoke all on public.player_degree_enrollments from anon, authenticated;
grant select on public.player_degree_enrollments to authenticated;
drop policy if exists player_degree_enrollments_read on public.player_degree_enrollments;
create policy player_degree_enrollments_read on public.player_degree_enrollments
  for select to authenticated using (user_id = auth.uid() or public.is_city_admin());

-- 3. Driving license enrollments (Police -> player_certificates)
create table if not exists public.player_license_enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  license_level smallint not null check (license_level in (1, 2, 3)),
  fee_paid bigint not null check (fee_paid > 0),
  started_at timestamptz not null default now(),
  completes_at timestamptz not null,
  status text not null default 'in_progress' check (status in ('in_progress', 'claimed'))
);
alter table public.player_license_enrollments enable row level security;
revoke all on public.player_license_enrollments from anon, authenticated;
grant select on public.player_license_enrollments to authenticated;
drop policy if exists player_license_enrollments_read on public.player_license_enrollments;
create policy player_license_enrollments_read on public.player_license_enrollments
  for select to authenticated using (user_id = auth.uid() or public.is_city_admin());

-- 4. Purchased mobiles (Management panel) & jewelry (Safe panel)
create table if not exists public.player_mobile_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_key text not null,
  item_name text not null,
  price bigint not null check (price > 0),
  purchased_at timestamptz not null default now()
);
alter table public.player_mobile_items enable row level security;
revoke all on public.player_mobile_items from anon, authenticated;
grant select on public.player_mobile_items to authenticated;
drop policy if exists player_mobile_items_read on public.player_mobile_items;
create policy player_mobile_items_read on public.player_mobile_items
  for select to authenticated using (user_id = auth.uid() or public.is_city_admin());

create table if not exists public.player_jewelry_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_key text not null,
  item_name text not null,
  price bigint not null check (price > 0),
  purchased_at timestamptz not null default now()
);
alter table public.player_jewelry_items enable row level security;
revoke all on public.player_jewelry_items from anon, authenticated;
grant select on public.player_jewelry_items to authenticated;
drop policy if exists player_jewelry_items_read on public.player_jewelry_items;
create policy player_jewelry_items_read on public.player_jewelry_items
  for select to authenticated using (user_id = auth.uid() or public.is_city_admin());

-- ======================== BANK RPCs ========================
create or replace function public.bank_deposit_v1(p_amount bigint, p_request_id uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_w public.player_wallets%rowtype;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'INVALID_AMOUNT'; end if;
  select * into v_w from public.player_wallets where user_id = v_user for update;
  if not found or v_w.balance < p_amount then raise exception 'NOT_ENOUGH_CASH'; end if;
  update public.player_wallets
  set balance = balance - p_amount,
      bank_account_balance = bank_account_balance + p_amount,
      updated_at = now()
  where user_id = v_user
  returning * into v_w;
  return jsonb_build_object('success', true, 'balance', v_w.balance, 'bank_account_balance', v_w.bank_account_balance);
end;
$function$;
revoke all on function public.bank_deposit_v1(bigint, uuid) from public, anon;
grant execute on function public.bank_deposit_v1(bigint, uuid) to authenticated;

create or replace function public.bank_withdraw_v1(p_amount bigint, p_request_id uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_w public.player_wallets%rowtype;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'INVALID_AMOUNT'; end if;
  select * into v_w from public.player_wallets where user_id = v_user for update;
  if not found or v_w.bank_account_balance < p_amount then raise exception 'NOT_ENOUGH_BANK_BALANCE'; end if;
  update public.player_wallets
  set balance = balance + p_amount,
      bank_account_balance = bank_account_balance - p_amount,
      updated_at = now()
  where user_id = v_user
  returning * into v_w;
  return jsonb_build_object('success', true, 'balance', v_w.balance, 'bank_account_balance', v_w.bank_account_balance);
end;
$function$;
revoke all on function public.bank_withdraw_v1(bigint, uuid) from public, anon;
grant execute on function public.bank_withdraw_v1(bigint, uuid) to authenticated;

create or replace function public.bank_invest_v1(p_amount bigint, p_duration_days integer, p_request_id uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_rate integer;
  v_profit bigint;
  v_w public.player_wallets%rowtype;
  v_inv public.bank_investments%rowtype;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'INVALID_AMOUNT'; end if;
  v_rate := case p_duration_days
    when 7 then 10
    when 14 then 20
    when 21 then 30
    when 28 then 40
    else null
  end;
  if v_rate is null then raise exception 'INVALID_PLAN'; end if;
  select * into v_w from public.player_wallets where user_id = v_user for update;
  if not found or v_w.bank_account_balance < p_amount then raise exception 'NOT_ENOUGH_BANK_BALANCE'; end if;
  v_profit := round((p_amount * v_rate) / 100.0);
  update public.player_wallets
  set bank_account_balance = bank_account_balance - p_amount, updated_at = now()
  where user_id = v_user;
  insert into public.bank_investments (user_id, principal_amount, rate_percent, duration_days, profit_amount, matures_at)
  values (v_user, p_amount, v_rate, p_duration_days, v_profit, now() + make_interval(days => p_duration_days))
  returning * into v_inv;
  return jsonb_build_object('success', true, 'investment_id', v_inv.id, 'profit_amount', v_profit, 'matures_at', v_inv.matures_at);
end;
$function$;
revoke all on function public.bank_invest_v1(bigint, integer, uuid) from public, anon;
grant execute on function public.bank_invest_v1(bigint, integer, uuid) to authenticated;

create or replace function public.bank_claim_investment_v1(p_investment_id uuid, p_request_id uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_inv public.bank_investments%rowtype;
  v_payout bigint;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_inv from public.bank_investments where id = p_investment_id for update;
  if not found or v_inv.user_id <> v_user or v_inv.status <> 'active' then raise exception 'INVESTMENT_NOT_FOUND'; end if;
  if v_inv.matures_at > now() then raise exception 'INVESTMENT_NOT_MATURED'; end if;
  v_payout := v_inv.principal_amount + v_inv.profit_amount;
  update public.bank_investments set status = 'claimed' where id = p_investment_id;
  update public.player_wallets set bank_account_balance = bank_account_balance + v_payout, updated_at = now() where user_id = v_user;
  return jsonb_build_object('success', true, 'payout', v_payout);
end;
$function$;
revoke all on function public.bank_claim_investment_v1(uuid, uuid) from public, anon;
grant execute on function public.bank_claim_investment_v1(uuid, uuid) to authenticated;

create or replace function public.lookup_player_by_account_v1(p_account_number text)
returns jsonb
language sql security definer set search_path = ''
as $function$
  select jsonb_build_object(
    'user_id', p.id,
    'username', p.username,
    'full_name', coalesce(nullif(trim(p.full_name), ''), p.username),
    'bank_account_number', p.bank_account_number
  )
  from public.profiles p
  where p.bank_account_number = trim(coalesce(p_account_number, ''))
  limit 1;
$function$;
revoke all on function public.lookup_player_by_account_v1(text) from public, anon;
grant execute on function public.lookup_player_by_account_v1(text) to authenticated;

create or replace function public.bank_transfer_by_account_v1(p_account_number text, p_amount bigint, p_request_id uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $function$
declare
  v_sender uuid := auth.uid();
  v_recip uuid;
  v_same_family boolean := false;
  v_fee bigint := 0;
  v_debit bigint;
  v_s_bal bigint;
  v_r_bal bigint;
  v_lock uuid;
begin
  if v_sender is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'INVALID_AMOUNT'; end if;
  select id into v_recip from public.profiles where bank_account_number = trim(coalesce(p_account_number, '')) limit 1;
  if v_recip is null then raise exception 'ACCOUNT_NOT_FOUND'; end if;
  if v_recip = v_sender then raise exception 'CANNOT_TRANSFER_TO_SELF'; end if;

  select exists (
    select 1 from public.family_memberships a
    join public.family_memberships b on b.family_id = a.family_id
    where a.user_id = v_sender and b.user_id = v_recip
  ) into v_same_family;

  v_fee := case when v_same_family then 0 else greatest(1, ceil(p_amount * 0.01)::bigint) end;
  v_debit := p_amount + v_fee;

  for v_lock in select uid from unnest(array[v_sender, v_recip]) as uid order by uid loop
    perform 1 from public.player_wallets where user_id = v_lock for update;
  end loop;

  select bank_account_balance into v_s_bal from public.player_wallets where user_id = v_sender;
  select bank_account_balance into v_r_bal from public.player_wallets where user_id = v_recip;
  if v_s_bal < v_debit then raise exception 'NOT_ENOUGH_BANK_BALANCE'; end if;

  update public.player_wallets set bank_account_balance = v_s_bal - v_debit, updated_at = now() where user_id = v_sender;
  update public.player_wallets set bank_account_balance = v_r_bal + p_amount, updated_at = now() where user_id = v_recip;
  return jsonb_build_object('success', true, 'amount', p_amount, 'fee', v_fee, 'same_family', v_same_family);
end;
$function$;
revoke all on function public.bank_transfer_by_account_v1(text, bigint, uuid) from public, anon;
grant execute on function public.bank_transfer_by_account_v1(text, bigint, uuid) to authenticated;

-- ======================== MUNICIPALITY RPCs ========================
create or replace function public.start_degree_enrollment_v1(p_degree_code text, p_request_id uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_fee bigint;
  v_w public.player_wallets%rowtype;
  v_row public.player_degree_enrollments%rowtype;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  v_fee := case p_degree_code
    when 'nursing' then 5000
    when 'officer' then 3000
    when 'management' then 3000
    else null
  end;
  if v_fee is null then raise exception 'INVALID_DEGREE'; end if;
  if exists (select 1 from public.player_degrees where user_id = v_user and degree_code = p_degree_code) then
    raise exception 'DEGREE_ALREADY_OWNED';
  end if;
  if exists (select 1 from public.player_degree_enrollments where user_id = v_user and degree_code = p_degree_code and status = 'in_progress') then
    raise exception 'ENROLLMENT_IN_PROGRESS';
  end if;
  select * into v_w from public.player_wallets where user_id = v_user for update;
  if not found or v_w.balance < v_fee then raise exception 'NOT_ENOUGH_CASH'; end if;
  update public.player_wallets set balance = balance - v_fee, updated_at = now() where user_id = v_user;
  insert into public.player_degree_enrollments (user_id, degree_code, fee_paid, completes_at)
  values (v_user, p_degree_code, v_fee, now() + interval '24 hours')
  returning * into v_row;
  return jsonb_build_object('success', true, 'enrollment_id', v_row.id, 'completes_at', v_row.completes_at);
end;
$function$;
revoke all on function public.start_degree_enrollment_v1(text, uuid) from public, anon;
grant execute on function public.start_degree_enrollment_v1(text, uuid) to authenticated;

create or replace function public.claim_degree_enrollment_v1(p_enrollment_id uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_row public.player_degree_enrollments%rowtype;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_row from public.player_degree_enrollments where id = p_enrollment_id for update;
  if not found or v_row.user_id <> v_user or v_row.status <> 'in_progress' then raise exception 'ENROLLMENT_NOT_FOUND'; end if;
  if v_row.completes_at > now() then raise exception 'NOT_READY_YET'; end if;
  insert into public.player_degrees (user_id, degree_code, issued_at)
  values (v_user, v_row.degree_code, now())
  on conflict (user_id, degree_code) do nothing;
  update public.player_degree_enrollments set status = 'claimed' where id = p_enrollment_id;
  return jsonb_build_object('success', true, 'degree_code', v_row.degree_code);
end;
$function$;
revoke all on function public.claim_degree_enrollment_v1(uuid) from public, anon;
grant execute on function public.claim_degree_enrollment_v1(uuid) to authenticated;

create or replace function public.renew_player_license_v1(p_license_type text, p_license_id uuid, p_request_id uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_fee bigint := 1000;
  v_w public.player_wallets%rowtype;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_w from public.player_wallets where user_id = v_user for update;
  if not found or v_w.balance < v_fee then raise exception 'NOT_ENOUGH_CASH'; end if;
  if p_license_type = 'store' then
    update public.player_store_jobs set status = 'active' where id = p_license_id and user_id = v_user;
  elsif p_license_type = 'taxi' then
    update public.player_taxi_companies set status = 'active' where id = p_license_id and user_id = v_user;
  elsif p_license_type = 'realtor' then
    update public.player_realtors set status = 'active' where id = p_license_id and user_id = v_user;
  else
    raise exception 'INVALID_LICENSE';
  end if;
  update public.player_wallets set balance = balance - v_fee, updated_at = now() where user_id = v_user;
  return jsonb_build_object('success', true, 'fee', v_fee);
end;
$function$;
revoke all on function public.renew_player_license_v1(text, uuid, uuid) from public, anon;
grant execute on function public.renew_player_license_v1(text, uuid, uuid) to authenticated;

-- ======================== POLICE DRIVING LICENSES ========================
create or replace function public.start_driving_license_v1(p_level smallint, p_request_id uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_fee bigint;
  v_hrs integer;
  v_w public.player_wallets%rowtype;
  v_row public.player_license_enrollments%rowtype;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_level = 1 then v_fee := 1000; v_hrs := 6;
  elsif p_level = 2 then v_fee := 2000; v_hrs := 24;
  elsif p_level = 3 then v_fee := 3000; v_hrs := 48;
  else raise exception 'INVALID_LEVEL';
  end if;
  if exists (select 1 from public.player_license_enrollments where user_id = v_user and license_level = p_level and status = 'in_progress') then
    raise exception 'ENROLLMENT_IN_PROGRESS';
  end if;
  select * into v_w from public.player_wallets where user_id = v_user for update;
  if not found or v_w.balance < v_fee then raise exception 'NOT_ENOUGH_CASH'; end if;
  update public.player_wallets set balance = balance - v_fee, updated_at = now() where user_id = v_user;
  insert into public.player_license_enrollments (user_id, license_level, fee_paid, completes_at)
  values (v_user, p_level, v_fee, now() + make_interval(hours => v_hrs))
  returning * into v_row;
  return jsonb_build_object('success', true, 'enrollment_id', v_row.id, 'completes_at', v_row.completes_at);
end;
$function$;
revoke all on function public.start_driving_license_v1(smallint, uuid) from public, anon;
grant execute on function public.start_driving_license_v1(smallint, uuid) to authenticated;

create or replace function public.claim_driving_license_v1(p_enrollment_id uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_row public.player_license_enrollments%rowtype;
  v_name text;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_row from public.player_license_enrollments where id = p_enrollment_id for update;
  if not found or v_row.user_id <> v_user or v_row.status <> 'in_progress' then raise exception 'ENROLLMENT_NOT_FOUND'; end if;
  if v_row.completes_at > now() then raise exception 'NOT_READY_YET'; end if;
  v_name := format('گواهینامه رانندگی سطح %s', v_row.license_level);
  insert into public.player_certificates (user_id, certificate_name, issued_at, is_valid)
  values (v_user, v_name, now(), true);
  update public.player_license_enrollments set status = 'claimed' where id = p_enrollment_id;
  return jsonb_build_object('success', true, 'certificate_name', v_name);
end;
$function$;
revoke all on function public.claim_driving_license_v1(uuid) from public, anon;
grant execute on function public.claim_driving_license_v1(uuid) to authenticated;

-- ======================== TAXI DIRECTORY ========================
create or replace function public.get_taxi_directory_v1()
returns jsonb
language sql security definer set search_path = ''
as $function$
  select coalesce(jsonb_agg(row_data order by total_income desc, vehicle_count desc), '[]'::jsonb)
  from (
    select
      coalesce(sum(tmv.total_earnings), 0) as total_income,
      count(tmv.id) filter (where tmv.status <> 'sold') as vehicle_count,
      jsonb_build_object(
        'id', tc.id,
        'company_name', tc.company_name,
        'owner_name', coalesce(p.username, 'PLAYER'),
        'total_income', coalesce(sum(tmv.total_earnings), 0),
        'vehicle_count', count(tmv.id) filter (where tmv.status <> 'sold'),
        'active_taxi_count', count(tmv.id) filter (where tmv.is_active = true and tmv.status = 'active')
      ) as row_data
    from public.player_taxi_companies tc
    left join public.profiles p on p.id = tc.user_id
    left join public.taxi_managed_vehicles tmv on tmv.owner_id = tc.user_id
    where tc.status = 'active'
    group by tc.id, tc.company_name, p.username
  ) t;
$function$;
revoke all on function public.get_taxi_directory_v1() from public, anon;
grant execute on function public.get_taxi_directory_v1() to authenticated;

-- ======================== SHOP HUB PURCHASES ========================
create or replace function public.buy_shop_mobile_v1(p_item_key text, p_item_name text, p_price bigint, p_request_id uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_w public.player_wallets%rowtype;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_price <= 0 then raise exception 'INVALID_PRICE'; end if;
  select * into v_w from public.player_wallets where user_id = v_user for update;
  if not found or v_w.balance < p_price then raise exception 'NOT_ENOUGH_CASH'; end if;
  update public.player_wallets set balance = balance - p_price, updated_at = now() where user_id = v_user;
  insert into public.player_mobile_items (user_id, item_key, item_name, price) values (v_user, p_item_key, p_item_name, p_price);
  return jsonb_build_object('success', true);
end;
$function$;
revoke all on function public.buy_shop_mobile_v1(text, text, bigint, uuid) from public, anon;
grant execute on function public.buy_shop_mobile_v1(text, text, bigint, uuid) to authenticated;

create or replace function public.buy_shop_jewelry_v1(p_item_key text, p_item_name text, p_price bigint, p_request_id uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_w public.player_wallets%rowtype;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_price <= 0 then raise exception 'INVALID_PRICE'; end if;
  select * into v_w from public.player_wallets where user_id = v_user for update;
  if not found or v_w.balance < p_price then raise exception 'NOT_ENOUGH_CASH'; end if;
  update public.player_wallets set balance = balance - p_price, updated_at = now() where user_id = v_user;
  insert into public.player_jewelry_items (user_id, item_key, item_name, price) values (v_user, p_item_key, p_item_name, p_price);
  return jsonb_build_object('success', true);
end;
$function$;
revoke all on function public.buy_shop_jewelry_v1(text, text, bigint, uuid) from public, anon;
grant execute on function public.buy_shop_jewelry_v1(text, text, bigint, uuid) to authenticated;

create or replace function public.buy_dealership_car_v1(p_car_key text, p_car_name text, p_price bigint, p_request_id uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_w public.player_wallets%rowtype;
  v_has_lic boolean := false;
  v_plate text;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_price <= 0 then raise exception 'INVALID_PRICE'; end if;
  select exists (
    select 1 from public.player_certificates c
    where c.user_id = v_user and c.is_valid = true
      and (lower(coalesce(c.certificate_name,'')) like '%driv%' or coalesce(c.certificate_name,'') like '%رانندگی%' or coalesce(c.certificate_name,'') like '%گواهینامه%')
  ) into v_has_lic;
  if not v_has_lic then raise exception 'DRIVING_LICENSE_REQUIRED'; end if;

  select * into v_w from public.player_wallets where user_id = v_user for update;
  if not found or v_w.balance < p_price then raise exception 'NOT_ENOUGH_CASH'; end if;
  update public.player_wallets set balance = balance - p_price, updated_at = now() where user_id = v_user;

  v_plate := 'NX-' || lpad(floor(random() * 9000 + 1000)::text, 4, '0');
  insert into public.player_vehicles (owner_id, make_model, plate, base_price, condition_percent, status)
  values (v_user, p_car_name, v_plate, p_price, 100, 'parked');
  return jsonb_build_object('success', true, 'plate', v_plate);
end;
$function$;
revoke all on function public.buy_dealership_car_v1(text, text, bigint, uuid) from public, anon;
grant execute on function public.buy_dealership_car_v1(text, text, bigint, uuid) to authenticated;

create or replace function public.get_public_shop_directory_v1()
returns jsonb
language sql security definer set search_path = ''
as $function$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', s.id,
    'store_type', s.store_type,
    'store_name', s.store_name,
    'category', s.category,
    'owner_name', coalesce(p.username, 'PLAYER')
  ) order by s.created_at desc), '[]'::jsonb)
  from public.player_store_jobs s
  left join public.profiles p on p.id = s.user_id
  where s.status = 'active';
$function$;
revoke all on function public.get_public_shop_directory_v1() from public, anon;
grant execute on function public.get_public_shop_directory_v1() to authenticated;
