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



-- ======================== HARDENING OVERRIDES ========================
-- The first draft above is retained for migration history, but all write RPCs
-- below replace it with server-priced, ledgered and replay-safe implementations.

alter table public.player_wallets
  add column if not exists bank_account_balance bigint not null default 0
  check (bank_account_balance >= 0);

create table if not exists public.building_service_requests (
  user_id uuid not null references auth.users(id) on delete cascade,
  operation text not null,
  request_id uuid not null,
  response jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id, operation, request_id)
);
alter table public.building_service_requests enable row level security;
revoke all on public.building_service_requests from anon, authenticated;

create table if not exists public.bank_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  transaction_type text not null check (transaction_type in (
    'deposit','withdrawal','transfer_out','transfer_in',
    'investment_open','investment_payout'
  )),
  amount bigint not null check (amount <> 0),
  balance_after bigint not null check (balance_after >= 0),
  idempotency_key text not null,
  reference_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique(user_id,idempotency_key)
);
create index if not exists bank_transactions_user_created_idx
  on public.bank_transactions(user_id,created_at desc);
alter table public.bank_transactions enable row level security;
revoke all on public.bank_transactions from anon,authenticated;
grant select on public.bank_transactions to authenticated;
drop policy if exists bank_transactions_read on public.bank_transactions;
create policy bank_transactions_read on public.bank_transactions
  for select to authenticated
  using (user_id=(select auth.uid()) or public.is_city_admin());

create table if not exists public.building_shop_catalog (
  item_key text primary key,
  category text not null check(category in ('mobile','jewelry')),
  item_name text not null,
  price bigint not null check(price>0),
  active boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.building_shop_catalog enable row level security;
revoke all on public.building_shop_catalog from anon,authenticated;
grant select on public.building_shop_catalog to authenticated;
drop policy if exists building_shop_catalog_read on public.building_shop_catalog;
create policy building_shop_catalog_read on public.building_shop_catalog
  for select to authenticated using (active or public.is_city_admin());

-- Add new transaction types without changing the existing wallet accounting rules.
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
    'mobile_purchase','jewelry_purchase','vehicle_purchase'
  ]::text[])
);
alter table public.wallet_transactions drop constraint if exists wallet_transactions_amount_sign_check;
alter table public.wallet_transactions add constraint wallet_transactions_amount_sign_check check (
  (
    transaction_type = any (array[
      'opening_balance','residential_rent','property_sale','salary','career_salary',
      'business_income','passive_income','job_reward','job_task_reward','part_time_job_reward',
      'crime_reward','territory_reward','family_battle_reward','refund',
      'bank_loan_disbursement','car_dealer_sale','bank_withdrawal'
    ]::text[]) and amount > 0
  ) or (
    transaction_type = any (array[
      'property_purchase','business_purchase','fine','police_fine','construction','upgrade',
      'recruitment','training','territory_operation','family_operation','municipal_fee',
      'legal_award','bank_debt_settlement','bank_loan_repayment','bank_debt_payment',
      'car_dealer_stock_purchase','bank_deposit','education_fee','license_fee',
      'mobile_purchase','jewelry_purchase','vehicle_purchase'
    ]::text[]) and amount < 0
  ) or (transaction_type='adjustment' and amount<>0)
);

create index if not exists player_degree_enrollments_user_status_idx
  on public.player_degree_enrollments(user_id,status,completes_at);
create index if not exists player_license_enrollments_user_status_idx
  on public.player_license_enrollments(user_id,status,completes_at);
create index if not exists player_mobile_items_user_purchased_idx
  on public.player_mobile_items(user_id,purchased_at desc);
create index if not exists player_jewelry_items_user_purchased_idx
  on public.player_jewelry_items(user_id,purchased_at desc);

-- Recreate the new tables' policies with statement-level auth lookups.
drop policy if exists bank_investments_read on public.bank_investments;
create policy bank_investments_read on public.bank_investments
  for select to authenticated using (user_id=(select auth.uid()) or public.is_city_admin());
drop policy if exists player_degree_enrollments_read on public.player_degree_enrollments;
create policy player_degree_enrollments_read on public.player_degree_enrollments
  for select to authenticated using (user_id=(select auth.uid()) or public.is_city_admin());
drop policy if exists player_license_enrollments_read on public.player_license_enrollments;
create policy player_license_enrollments_read on public.player_license_enrollments
  for select to authenticated using (user_id=(select auth.uid()) or public.is_city_admin());
drop policy if exists player_mobile_items_read on public.player_mobile_items;
create policy player_mobile_items_read on public.player_mobile_items
  for select to authenticated using (user_id=(select auth.uid()) or public.is_city_admin());
drop policy if exists player_jewelry_items_read on public.player_jewelry_items;
create policy player_jewelry_items_read on public.player_jewelry_items
  for select to authenticated using (user_id=(select auth.uid()) or public.is_city_admin());

create or replace function public.admin_upsert_building_shop_item_v1(
  p_item_key text,p_category text,p_item_name text,p_price bigint,p_active boolean default true
) returns jsonb language plpgsql security definer set search_path=''
as $function$
begin
  if auth.uid() is null or not public.is_city_admin() then raise exception 'ADMIN_REQUIRED'; end if;
  if p_item_key is null or length(trim(p_item_key)) not between 1 and 80
    or p_category not in ('mobile','jewelry')
    or p_item_name is null or length(trim(p_item_name)) not between 1 and 120
    or p_price is null or p_price<=0 then raise exception 'INVALID_CATALOG_ITEM'; end if;
  insert into public.building_shop_catalog(item_key,category,item_name,price,active,updated_at)
  values(trim(p_item_key),p_category,trim(p_item_name),p_price,coalesce(p_active,true),now())
  on conflict(item_key) do update set category=excluded.category,item_name=excluded.item_name,
    price=excluded.price,active=excluded.active,updated_at=now();
  return jsonb_build_object('success',true);
end;
$function$;
revoke all on function public.admin_upsert_building_shop_item_v1(text,text,text,bigint,boolean) from public,anon;
grant execute on function public.admin_upsert_building_shop_item_v1(text,text,text,bigint,boolean) to authenticated;

create or replace function public.bank_deposit_v1(p_amount bigint,p_request_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare u uuid:=auth.uid(); w public.player_wallets%rowtype; r jsonb; k text;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_request_id is null or p_amount is null or p_amount<=0 then raise exception 'INVALID_REQUEST'; end if;
  select * into w from public.player_wallets where user_id=u for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;
  select response into r from public.building_service_requests where user_id=u and operation='bank_deposit' and request_id=p_request_id;
  if r is not null then return r || jsonb_build_object('replayed',true); end if;
  if w.balance<p_amount then raise exception 'NOT_ENOUGH_CASH'; end if;
  update public.player_wallets set balance=balance-p_amount,bank_account_balance=bank_account_balance+p_amount,updated_at=now()
    where user_id=u returning * into w;
  k:='building:bank_deposit:'||p_request_id::text;
  insert into public.wallet_transactions(user_id,transaction_type,amount,balance_after,idempotency_key,reference_type,reference_id,metadata)
    values(u,'bank_deposit',-p_amount,w.balance,k,'bank_deposit',p_request_id::text,'{}'::jsonb);
  insert into public.bank_transactions(user_id,transaction_type,amount,balance_after,idempotency_key,reference_id)
    values(u,'deposit',p_amount,w.bank_account_balance,k,p_request_id::text);
  r:=jsonb_build_object('success',true,'balance',w.balance,'bank_account_balance',w.bank_account_balance);
  insert into public.building_service_requests values(u,'bank_deposit',p_request_id,r,now());
  return r;
end;
$function$;

create or replace function public.bank_withdraw_v1(p_amount bigint,p_request_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare u uuid:=auth.uid(); w public.player_wallets%rowtype; r jsonb; k text;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_request_id is null or p_amount is null or p_amount<=0 then raise exception 'INVALID_REQUEST'; end if;
  select * into w from public.player_wallets where user_id=u for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;
  select response into r from public.building_service_requests where user_id=u and operation='bank_withdraw' and request_id=p_request_id;
  if r is not null then return r || jsonb_build_object('replayed',true); end if;
  if w.bank_account_balance<p_amount then raise exception 'NOT_ENOUGH_BANK_BALANCE'; end if;
  update public.player_wallets set balance=balance+p_amount,bank_account_balance=bank_account_balance-p_amount,updated_at=now()
    where user_id=u returning * into w;
  k:='building:bank_withdraw:'||p_request_id::text;
  insert into public.wallet_transactions(user_id,transaction_type,amount,balance_after,idempotency_key,reference_type,reference_id,metadata)
    values(u,'bank_withdrawal',p_amount,w.balance,k,'bank_withdrawal',p_request_id::text,'{}'::jsonb);
  insert into public.bank_transactions(user_id,transaction_type,amount,balance_after,idempotency_key,reference_id)
    values(u,'withdrawal',-p_amount,w.bank_account_balance,k,p_request_id::text);
  r:=jsonb_build_object('success',true,'balance',w.balance,'bank_account_balance',w.bank_account_balance);
  insert into public.building_service_requests values(u,'bank_withdraw',p_request_id,r,now());
  return r;
end;
$function$;

create or replace function public.bank_invest_v1(p_amount bigint,p_duration_days integer,p_request_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare u uuid:=auth.uid(); w public.player_wallets%rowtype; inv public.bank_investments%rowtype; rate integer; profit bigint; r jsonb; k text;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_request_id is null or p_amount is null or p_amount<=0 then raise exception 'INVALID_REQUEST'; end if;
  rate:=case p_duration_days when 7 then 10 when 14 then 20 when 21 then 30 when 28 then 40 else null end;
  if rate is null then raise exception 'INVALID_PLAN'; end if;
  select * into w from public.player_wallets where user_id=u for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;
  select response into r from public.building_service_requests where user_id=u and operation='bank_invest' and request_id=p_request_id;
  if r is not null then return r || jsonb_build_object('replayed',true); end if;
  if w.bank_account_balance<p_amount then raise exception 'NOT_ENOUGH_BANK_BALANCE'; end if;
  profit:=round((p_amount::numeric*rate)/100)::bigint;
  update public.player_wallets set bank_account_balance=bank_account_balance-p_amount,updated_at=now()
    where user_id=u returning * into w;
  insert into public.bank_investments(user_id,principal_amount,rate_percent,duration_days,profit_amount,matures_at)
    values(u,p_amount,rate,p_duration_days,profit,now()+make_interval(days=>p_duration_days)) returning * into inv;
  k:='building:bank_invest:'||p_request_id::text;
  insert into public.bank_transactions(user_id,transaction_type,amount,balance_after,idempotency_key,reference_id,metadata)
    values(u,'investment_open',-p_amount,w.bank_account_balance,k,inv.id::text,jsonb_build_object('rate_percent',rate,'duration_days',p_duration_days));
  r:=jsonb_build_object('success',true,'investment_id',inv.id,'profit_amount',profit,'matures_at',inv.matures_at);
  insert into public.building_service_requests values(u,'bank_invest',p_request_id,r,now());
  return r;
end;
$function$;

create or replace function public.bank_claim_investment_v1(p_investment_id uuid,p_request_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare u uuid:=auth.uid(); inv public.bank_investments%rowtype; w public.player_wallets%rowtype; payout bigint; r jsonb; k text;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_request_id is null or p_investment_id is null then raise exception 'INVALID_REQUEST'; end if;
  select * into inv from public.bank_investments where id=p_investment_id for update;
  if not found or inv.user_id<>u then raise exception 'INVESTMENT_NOT_FOUND'; end if;
  select response into r from public.building_service_requests where user_id=u and operation='bank_claim_investment' and request_id=p_request_id;
  if r is not null then return r || jsonb_build_object('replayed',true); end if;
  if inv.status<>'active' then raise exception 'INVESTMENT_ALREADY_CLAIMED'; end if;
  if inv.matures_at>now() then raise exception 'INVESTMENT_NOT_MATURED'; end if;
  select * into w from public.player_wallets where user_id=u for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;
  payout:=inv.principal_amount+inv.profit_amount;
  update public.bank_investments set status='claimed' where id=inv.id;
  update public.player_wallets set bank_account_balance=bank_account_balance+payout,updated_at=now()
    where user_id=u returning * into w;
  k:='building:bank_claim_investment:'||p_request_id::text;
  insert into public.bank_transactions(user_id,transaction_type,amount,balance_after,idempotency_key,reference_id)
    values(u,'investment_payout',payout,w.bank_account_balance,k,inv.id::text);
  r:=jsonb_build_object('success',true,'payout',payout,'bank_account_balance',w.bank_account_balance);
  insert into public.building_service_requests values(u,'bank_claim_investment',p_request_id,r,now());
  return r;
end;
$function$;

create or replace function public.lookup_player_by_account_v1(p_account_number text)
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare result jsonb;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  if trim(coalesce(p_account_number,'')) !~ '^[0-9]{6}$' then raise exception 'INVALID_ACCOUNT_NUMBER'; end if;
  select jsonb_build_object('username',p.username,'full_name',coalesce(nullif(trim(p.full_name),''),p.username),
    'bank_account_number',p.bank_account_number)
  into result from public.profiles p where p.bank_account_number=trim(p_account_number) limit 1;
  if result is null then raise exception 'ACCOUNT_NOT_FOUND'; end if;
  return result;
end;
$function$;

create or replace function public.bank_transfer_by_account_v1(p_account_number text,p_amount bigint,p_request_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare u uuid:=auth.uid(); recip uuid; same_family boolean:=false; fee bigint; debit bigint;
  lock_id uuid; sender_w public.player_wallets%rowtype; recip_w public.player_wallets%rowtype; r jsonb; k text;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_request_id is null or p_amount is null or p_amount<=0 then raise exception 'INVALID_REQUEST'; end if;
  if trim(coalesce(p_account_number,'')) !~ '^[0-9]{6}$' then raise exception 'INVALID_ACCOUNT_NUMBER'; end if;
  select id into recip from public.profiles where bank_account_number=trim(p_account_number) limit 1;
  if recip is null then raise exception 'ACCOUNT_NOT_FOUND'; end if;
  if recip=u then raise exception 'CANNOT_TRANSFER_TO_SELF'; end if;
  for lock_id in select x from unnest(array[u,recip]) as t(x) order by x loop
    perform 1 from public.player_wallets where user_id=lock_id for update;
  end loop;
  select response into r from public.building_service_requests where user_id=u and operation='bank_transfer' and request_id=p_request_id;
  if r is not null then return r || jsonb_build_object('replayed',true); end if;
  select * into sender_w from public.player_wallets where user_id=u;
  select * into recip_w from public.player_wallets where user_id=recip;
  if sender_w.user_id is null or recip_w.user_id is null then raise exception 'WALLET_NOT_FOUND'; end if;
  select exists(select 1 from public.family_memberships a join public.family_memberships b on b.family_id=a.family_id
    where a.user_id=u and b.user_id=recip) into same_family;
  fee:=case when same_family then 0 else greatest(1,ceil(p_amount::numeric*0.01)::bigint) end;
  debit:=p_amount+fee;
  if sender_w.bank_account_balance<debit then raise exception 'NOT_ENOUGH_BANK_BALANCE'; end if;
  update public.player_wallets set bank_account_balance=bank_account_balance-debit,updated_at=now()
    where user_id=u returning * into sender_w;
  update public.player_wallets set bank_account_balance=bank_account_balance+p_amount,updated_at=now()
    where user_id=recip returning * into recip_w;
  k:='building:bank_transfer:'||p_request_id::text;
  insert into public.bank_transactions(user_id,transaction_type,amount,balance_after,idempotency_key,reference_id,metadata)
    values(u,'transfer_out',-debit,sender_w.bank_account_balance,k||':out',p_request_id::text,jsonb_build_object('recipient',recip,'amount',p_amount,'fee',fee)),
          (recip,'transfer_in',p_amount,recip_w.bank_account_balance,k||':in',p_request_id::text,jsonb_build_object('sender',u));
  r:=jsonb_build_object('success',true,'amount',p_amount,'fee',fee,'same_family',same_family,'bank_account_balance',sender_w.bank_account_balance);
  insert into public.building_service_requests values(u,'bank_transfer',p_request_id,r,now());
  return r;
end;
$function$;

create or replace function public.start_degree_enrollment_v1(p_degree_code text,p_request_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare u uuid:=auth.uid(); fee bigint; w public.player_wallets%rowtype; rowx public.player_degree_enrollments%rowtype; r jsonb; k text;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_request_id is null then raise exception 'INVALID_REQUEST'; end if;
  fee:=case p_degree_code when 'nursing' then 5000 when 'officer' then 3000 when 'management' then 3000 else null end;
  if fee is null then raise exception 'INVALID_DEGREE'; end if;
  select * into w from public.player_wallets where user_id=u for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;
  select response into r from public.building_service_requests where user_id=u and operation='degree_enroll' and request_id=p_request_id;
  if r is not null then return r || jsonb_build_object('replayed',true); end if;
  if exists(select 1 from public.player_degrees where user_id=u and degree_code=p_degree_code) then raise exception 'DEGREE_ALREADY_OWNED'; end if;
  if exists(select 1 from public.player_degree_enrollments where user_id=u and degree_code=p_degree_code and status='in_progress') then raise exception 'ENROLLMENT_IN_PROGRESS'; end if;
  if w.balance<fee then raise exception 'NOT_ENOUGH_CASH'; end if;
  update public.player_wallets set balance=balance-fee,updated_at=now() where user_id=u returning * into w;
  insert into public.player_degree_enrollments(user_id,degree_code,fee_paid,completes_at)
    values(u,p_degree_code,fee,now()+interval '24 hours') returning * into rowx;
  k:='building:degree_enroll:'||p_request_id::text;
  insert into public.wallet_transactions(user_id,transaction_type,amount,balance_after,idempotency_key,reference_type,reference_id,metadata)
    values(u,'education_fee',-fee,w.balance,k,'degree_enrollment',rowx.id::text,jsonb_build_object('degree_code',p_degree_code));
  r:=jsonb_build_object('success',true,'enrollment_id',rowx.id,'completes_at',rowx.completes_at);
  insert into public.building_service_requests values(u,'degree_enroll',p_request_id,r,now());
  return r;
end;
$function$;

create or replace function public.claim_degree_enrollment_v1(p_enrollment_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare u uuid:=auth.uid(); rowx public.player_degree_enrollments%rowtype;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into rowx from public.player_degree_enrollments where id=p_enrollment_id for update;
  if not found or rowx.user_id<>u then raise exception 'ENROLLMENT_NOT_FOUND'; end if;
  if rowx.status='claimed' then return jsonb_build_object('success',true,'degree_code',rowx.degree_code,'replayed',true); end if;
  if rowx.status<>'in_progress' then raise exception 'INVALID_ENROLLMENT_STATUS'; end if;
  if rowx.completes_at>now() then raise exception 'NOT_READY_YET'; end if;
  insert into public.player_degrees(user_id,degree_code,issued_at) values(u,rowx.degree_code,now())
    on conflict(user_id,degree_code) do nothing;
  update public.player_degree_enrollments set status='claimed' where id=rowx.id;
  return jsonb_build_object('success',true,'degree_code',rowx.degree_code);
end;
$function$;

create or replace function public.renew_player_license_v1(p_license_type text,p_license_id uuid,p_request_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare u uuid:=auth.uid(); w public.player_wallets%rowtype; r jsonb; n integer; k text; fee bigint:=1000;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_request_id is null or p_license_id is null then raise exception 'INVALID_REQUEST'; end if;
  select * into w from public.player_wallets where user_id=u for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;
  select response into r from public.building_service_requests where user_id=u and operation='license_renew' and request_id=p_request_id;
  if r is not null then return r || jsonb_build_object('replayed',true); end if;
  if w.balance<fee then raise exception 'NOT_ENOUGH_CASH'; end if;
  if p_license_type='store' then
    update public.player_store_jobs set status='active' where id=p_license_id and user_id=u and status<>'active';
  elsif p_license_type='taxi' then
    update public.player_taxi_companies set status='active' where id=p_license_id and user_id=u and status<>'active';
  elsif p_license_type='realtor' then
    update public.player_realtors set status='active' where user_id=u and unit_id=p_license_id and status<>'active';
  else raise exception 'INVALID_LICENSE'; end if;
  get diagnostics n=row_count;
  if n<>1 then raise exception 'LICENSE_NOT_RENEWABLE'; end if;
  update public.player_wallets set balance=balance-fee,updated_at=now() where user_id=u returning * into w;
  k:='building:license_renew:'||p_request_id::text;
  insert into public.wallet_transactions(user_id,transaction_type,amount,balance_after,idempotency_key,reference_type,reference_id,metadata)
    values(u,'license_fee',-fee,w.balance,k,'license_renewal',p_license_id::text,jsonb_build_object('license_type',p_license_type));
  r:=jsonb_build_object('success',true,'fee',fee,'balance',w.balance);
  insert into public.building_service_requests values(u,'license_renew',p_request_id,r,now());
  return r;
end;
$function$;

create or replace function public.start_driving_license_v1(p_level smallint,p_request_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare u uuid:=auth.uid(); fee bigint; hrs integer; w public.player_wallets%rowtype; rowx public.player_license_enrollments%rowtype; r jsonb; k text;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_request_id is null then raise exception 'INVALID_REQUEST'; end if;
  if p_level=1 then fee:=1000; hrs:=6; elsif p_level=2 then fee:=2000; hrs:=24; elsif p_level=3 then fee:=3000; hrs:=48; else raise exception 'INVALID_LEVEL'; end if;
  select * into w from public.player_wallets where user_id=u for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;
  select response into r from public.building_service_requests where user_id=u and operation='driving_license_start' and request_id=p_request_id;
  if r is not null then return r || jsonb_build_object('replayed',true); end if;
  if exists(select 1 from public.player_license_enrollments where user_id=u and license_level=p_level and status='in_progress') then raise exception 'ENROLLMENT_IN_PROGRESS'; end if;
  if w.balance<fee then raise exception 'NOT_ENOUGH_CASH'; end if;
  update public.player_wallets set balance=balance-fee,updated_at=now() where user_id=u returning * into w;
  insert into public.player_license_enrollments(user_id,license_level,fee_paid,completes_at)
    values(u,p_level,fee,now()+make_interval(hours=>hrs)) returning * into rowx;
  k:='building:driving_license_start:'||p_request_id::text;
  insert into public.wallet_transactions(user_id,transaction_type,amount,balance_after,idempotency_key,reference_type,reference_id,metadata)
    values(u,'license_fee',-fee,w.balance,k,'driving_license_enrollment',rowx.id::text,jsonb_build_object('level',p_level));
  r:=jsonb_build_object('success',true,'enrollment_id',rowx.id,'completes_at',rowx.completes_at);
  insert into public.building_service_requests values(u,'driving_license_start',p_request_id,r,now());
  return r;
end;
$function$;

create or replace function public.claim_driving_license_v1(p_enrollment_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare u uuid:=auth.uid(); rowx public.player_license_enrollments%rowtype; nm text;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into rowx from public.player_license_enrollments where id=p_enrollment_id for update;
  if not found or rowx.user_id<>u then raise exception 'ENROLLMENT_NOT_FOUND'; end if;
  nm:=format('گواهینامه رانندگی سطح %s',rowx.license_level);
  if rowx.status='claimed' then return jsonb_build_object('success',true,'certificate_name',nm,'replayed',true); end if;
  if rowx.status<>'in_progress' then raise exception 'INVALID_ENROLLMENT_STATUS'; end if;
  if rowx.completes_at>now() then raise exception 'NOT_READY_YET'; end if;
  insert into public.player_certificates(user_id,certificate_name,issued_at,is_valid)
    select u,nm,now(),true
    where not exists(select 1 from public.player_certificates where user_id=u and certificate_name=nm and is_valid=true);
  update public.player_license_enrollments set status='claimed' where id=rowx.id;
  return jsonb_build_object('success',true,'certificate_name',nm);
end;
$function$;

create or replace function public.buy_shop_mobile_v1(p_item_key text,p_item_name text,p_price bigint,p_request_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare u uuid:=auth.uid(); w public.player_wallets%rowtype; c public.building_shop_catalog%rowtype; r jsonb; k text;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_request_id is null or p_item_key is null then raise exception 'INVALID_REQUEST'; end if;
  select * into w from public.player_wallets where user_id=u for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;
  select response into r from public.building_service_requests where user_id=u and operation='mobile_buy' and request_id=p_request_id;
  if r is not null then return r || jsonb_build_object('replayed',true); end if;
  select * into c from public.building_shop_catalog where item_key=p_item_key and category='mobile' and active=true;
  if not found then raise exception 'CATALOG_ITEM_UNAVAILABLE'; end if;
  if w.balance<c.price then raise exception 'NOT_ENOUGH_CASH'; end if;
  update public.player_wallets set balance=balance-c.price,updated_at=now() where user_id=u returning * into w;
  insert into public.player_mobile_items(user_id,item_key,item_name,price) values(u,c.item_key,c.item_name,c.price);
  k:='building:mobile_buy:'||p_request_id::text;
  insert into public.wallet_transactions(user_id,transaction_type,amount,balance_after,idempotency_key,reference_type,reference_id,metadata)
    values(u,'mobile_purchase',-c.price,w.balance,k,'mobile_item',c.item_key,jsonb_build_object('item_name',c.item_name));
  r:=jsonb_build_object('success',true,'item_key',c.item_key,'item_name',c.item_name,'price',c.price,'balance',w.balance);
  insert into public.building_service_requests values(u,'mobile_buy',p_request_id,r,now());
  return r;
end;
$function$;

create or replace function public.buy_shop_jewelry_v1(p_item_key text,p_item_name text,p_price bigint,p_request_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare u uuid:=auth.uid(); w public.player_wallets%rowtype; c public.building_shop_catalog%rowtype; r jsonb; k text;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_request_id is null or p_item_key is null then raise exception 'INVALID_REQUEST'; end if;
  select * into w from public.player_wallets where user_id=u for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;
  select response into r from public.building_service_requests where user_id=u and operation='jewelry_buy' and request_id=p_request_id;
  if r is not null then return r || jsonb_build_object('replayed',true); end if;
  select * into c from public.building_shop_catalog where item_key=p_item_key and category='jewelry' and active=true;
  if not found then raise exception 'CATALOG_ITEM_UNAVAILABLE'; end if;
  if w.balance<c.price then raise exception 'NOT_ENOUGH_CASH'; end if;
  update public.player_wallets set balance=balance-c.price,updated_at=now() where user_id=u returning * into w;
  insert into public.player_jewelry_items(user_id,item_key,item_name,price) values(u,c.item_key,c.item_name,c.price);
  k:='building:jewelry_buy:'||p_request_id::text;
  insert into public.wallet_transactions(user_id,transaction_type,amount,balance_after,idempotency_key,reference_type,reference_id,metadata)
    values(u,'jewelry_purchase',-c.price,w.balance,k,'jewelry_item',c.item_key,jsonb_build_object('item_name',c.item_name));
  r:=jsonb_build_object('success',true,'item_key',c.item_key,'item_name',c.item_name,'price',c.price,'balance',w.balance);
  insert into public.building_service_requests values(u,'jewelry_buy',p_request_id,r,now());
  return r;
end;
$function$;

create or replace function public.buy_dealership_car_v1(p_car_key text,p_car_name text,p_price bigint,p_request_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare u uuid:=auth.uid(); w public.player_wallets%rowtype; c public.car_dealer_catalog%rowtype;
  has_lic boolean; plate text; r jsonb; k text; car_label text;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_request_id is null or p_car_key is null then raise exception 'INVALID_REQUEST'; end if;
  select * into w from public.player_wallets where user_id=u for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;
  select response into r from public.building_service_requests where user_id=u and operation='car_buy' and request_id=p_request_id;
  if r is not null then return r || jsonb_build_object('replayed',true); end if;
  select * into c from public.car_dealer_catalog where id=p_car_key and active=true;
  if not found then raise exception 'CAR_NOT_AVAILABLE'; end if;
  select exists(select 1 from public.player_certificates x where x.user_id=u and x.is_valid=true
    and (lower(coalesce(x.certificate_name,'')) like '%driv%' or coalesce(x.certificate_name,'') like '%رانندگی%' or coalesce(x.certificate_name,'') like '%گواهینامه%'))
    into has_lic;
  if not has_lic then raise exception 'DRIVING_LICENSE_REQUIRED'; end if;
  if w.balance<c.purchase_price then raise exception 'NOT_ENOUGH_CASH'; end if;
  update public.player_wallets set balance=balance-c.purchase_price,updated_at=now() where user_id=u returning * into w;
  car_label:=trim(c.brand||' '||c.model);
  loop
    plate:='NX-'||lpad(floor(random()*900000+100000)::text,6,'0');
    exit when not exists(select 1 from public.player_vehicles where plate=plate);
  end loop;
  insert into public.player_vehicles(owner_id,make_model,plate,base_price,condition_percent,status)
    values(u,car_label,plate,c.purchase_price,100,'parked');
  k:='building:car_buy:'||p_request_id::text;
  insert into public.wallet_transactions(user_id,transaction_type,amount,balance_after,idempotency_key,reference_type,reference_id,metadata)
    values(u,'vehicle_purchase',-c.purchase_price,w.balance,k,'car_catalog',c.id,jsonb_build_object('brand',c.brand,'model',c.model,'plate',plate));
  r:=jsonb_build_object('success',true,'plate',plate,'make_model',car_label,'price',c.purchase_price,'balance',w.balance);
  insert into public.building_service_requests values(u,'car_buy',p_request_id,r,now());
  return r;
end;
$function$;

-- Explicit grants: only authenticated players can call player RPCs.
revoke all on function public.bank_deposit_v1(bigint,uuid) from public,anon;
revoke all on function public.bank_withdraw_v1(bigint,uuid) from public,anon;
revoke all on function public.bank_invest_v1(bigint,integer,uuid) from public,anon;
revoke all on function public.bank_claim_investment_v1(uuid,uuid) from public,anon;
revoke all on function public.lookup_player_by_account_v1(text) from public,anon;
revoke all on function public.bank_transfer_by_account_v1(text,bigint,uuid) from public,anon;
revoke all on function public.start_degree_enrollment_v1(text,uuid) from public,anon;
revoke all on function public.claim_degree_enrollment_v1(uuid) from public,anon;
revoke all on function public.renew_player_license_v1(text,uuid,uuid) from public,anon;
revoke all on function public.start_driving_license_v1(smallint,uuid) from public,anon;
revoke all on function public.claim_driving_license_v1(uuid) from public,anon;
revoke all on function public.buy_shop_mobile_v1(text,text,bigint,uuid) from public,anon;
revoke all on function public.buy_shop_jewelry_v1(text,text,bigint,uuid) from public,anon;
revoke all on function public.buy_dealership_car_v1(text,text,bigint,uuid) from public,anon;
grant execute on function public.bank_deposit_v1(bigint,uuid) to authenticated;
grant execute on function public.bank_withdraw_v1(bigint,uuid) to authenticated;
grant execute on function public.bank_invest_v1(bigint,integer,uuid) to authenticated;
grant execute on function public.bank_claim_investment_v1(uuid,uuid) to authenticated;
grant execute on function public.lookup_player_by_account_v1(text) to authenticated;
grant execute on function public.bank_transfer_by_account_v1(text,bigint,uuid) to authenticated;
grant execute on function public.start_degree_enrollment_v1(text,uuid) to authenticated;
grant execute on function public.claim_degree_enrollment_v1(uuid) to authenticated;
grant execute on function public.renew_player_license_v1(text,uuid,uuid) to authenticated;
grant execute on function public.start_driving_license_v1(smallint,uuid) to authenticated;
grant execute on function public.claim_driving_license_v1(uuid) to authenticated;
grant execute on function public.buy_shop_mobile_v1(text,text,bigint,uuid) to authenticated;
grant execute on function public.buy_shop_jewelry_v1(text,text,bigint,uuid) to authenticated;
grant execute on function public.buy_dealership_car_v1(text,text,bigint,uuid) to authenticated;
