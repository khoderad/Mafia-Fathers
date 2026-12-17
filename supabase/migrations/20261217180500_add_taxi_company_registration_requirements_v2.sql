create table if not exists public.player_driving_licenses (
  user_id uuid primary key references auth.users(id) on delete cascade,
  status text not null default 'active' check (status in ('active','revoked')),
  issued_by uuid references auth.users(id),
  issued_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.player_driving_licenses enable row level security;
drop policy if exists "Players can view own driving license" on public.player_driving_licenses;
create policy "Players can view own driving license"
on public.player_driving_licenses for select to authenticated
using ((select auth.uid()) = user_id);
revoke all on public.player_driving_licenses from anon, authenticated;
grant select on public.player_driving_licenses to authenticated;

create or replace function public.admin_set_player_driving_license_v1(p_user_id uuid, p_active boolean)
returns jsonb language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null or not public.is_city_admin() then raise exception 'ADMIN_ONLY'; end if;
  if p_user_id is null or p_active is null then raise exception 'INVALID_REQUEST'; end if;
  if p_active then
    insert into public.player_driving_licenses(user_id,status,issued_by,issued_at,updated_at)
    values(p_user_id,'active',auth.uid(),now(),now())
    on conflict(user_id) do update set status='active',issued_by=auth.uid(),issued_at=now(),updated_at=now();
  else
    update public.player_driving_licenses set status='revoked',updated_at=now() where user_id=p_user_id;
  end if;
  return jsonb_build_object('success',true,'user_id',p_user_id,'active',p_active);
end;
$$;
revoke all on function public.admin_set_player_driving_license_v1(uuid,boolean) from public, anon;
grant execute on function public.admin_set_player_driving_license_v1(uuid,boolean) to authenticated;

create or replace function public.get_taxi_registration_status_v1()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  u uuid := auth.uid();
  office public.player_commercial_offices%rowtype;
  vehicle_count integer := 0;
  has_license boolean := false;
  wallet_balance bigint := 0;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into office from public.player_commercial_offices where user_id=u and status='active';
  if found and (
    office.unit_id is null or not exists (
      select 1 from public.residential_units ru
      join public.residential_buildings rb on rb.id=ru.building_id
      where ru.id=office.unit_id and ru.owner_id=u and ru.property_use='shop' and rb.building_type='commercial'
    )
  ) then office.user_id := null; end if;
  select count(*)::integer into vehicle_count from public.player_vehicles
  where owner_id=u and status='available' and condition_percent>0;
  select exists(select 1 from public.player_driving_licenses where user_id=u and status='active') into has_license;
  select coalesce((select balance from public.player_wallets where user_id=u),0) into wallet_balance;
  return jsonb_build_object(
    'has_office', office.user_id is not null and office.office_type in ('general','taxi'),
    'office_type', office.office_type, 'company_name', office.company_name,
    'vehicle_count', vehicle_count, 'has_license', has_license,
    'wallet_balance', wallet_balance,
    'is_registered', office.user_id is not null and office.office_type='taxi'
  );
end;
$$;
revoke all on function public.get_taxi_registration_status_v1() from public, anon;
grant execute on function public.get_taxi_registration_status_v1() to authenticated;

create or replace function public.register_taxi_company_wallet_v2(
  p_company_name text, p_request_id uuid, p_accept_terms boolean
)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  u uuid := auth.uid();
  clean_name text := btrim(coalesce(p_company_name,''));
  office public.player_commercial_offices%rowtype;
  vehicle_count integer := 0;
  wallet_balance bigint;
  wallet_after bigint;
  tx public.wallet_transactions%rowtype;
  tx_key text;
  license_ok boolean;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_request_id is null or p_accept_terms is distinct from true then raise exception 'TERMS_NOT_ACCEPTED'; end if;
  if char_length(clean_name) not between 2 and 40 then raise exception 'INVALID_COMPANY_NAME'; end if;
  if not public.wallet_mode_active() then raise exception 'WALLET_MODE_NOT_ACTIVE'; end if;
  tx_key := 'taxi-company-registration:' || p_request_id::text;
  select * into tx from public.wallet_transactions where user_id=u and idempotency_key=tx_key;
  if found then return jsonb_build_object('success',true,'replayed',true,'company_name',clean_name,'fee',1000,'balance',tx.balance_after); end if;

  select * into office from public.player_commercial_offices where user_id=u for update;
  if not found or office.status<>'active' or office.office_type not in ('general','taxi') then raise exception 'TAXI_STRUCTURE_UNIT_REQUIRED'; end if;
  if not exists (
    select 1 from public.residential_units ru
    join public.residential_buildings rb on rb.id=ru.building_id
    where ru.id=office.unit_id and ru.owner_id=u and ru.property_use='shop' and rb.building_type='commercial'
  ) then raise exception 'TAXI_STRUCTURE_UNIT_REQUIRED'; end if;

  select count(*)::integer into vehicle_count from public.player_vehicles
  where owner_id=u and status='available' and condition_percent>0;
  if vehicle_count < 5 then raise exception 'MINIMUM_FIVE_OWNED_VEHICLES_REQUIRED'; end if;
  select exists(select 1 from public.player_driving_licenses where user_id=u and status='active') into license_ok;
  if not license_ok then raise exception 'DRIVING_LICENSE_REQUIRED'; end if;

  if office.office_type='taxi' then
    return jsonb_build_object('success',true,'replayed',true,'company_name',office.company_name,'fee',0,
      'balance',(select balance from public.player_wallets where user_id=u));
  end if;
  select balance into wallet_balance from public.player_wallets where user_id=u for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;
  if wallet_balance < 1000 then raise exception 'INSUFFICIENT_FUNDS'; end if;
  wallet_after := wallet_balance - 1000;
  update public.player_wallets set balance=wallet_after,updated_at=now() where user_id=u;
  insert into public.wallet_transactions(user_id,transaction_type,amount,balance_after,idempotency_key,reference_type,reference_id,metadata)
  values(u,'municipal_fee',-1000,wallet_after,tx_key,'taxi_company_registration',office.unit_id::text,
    jsonb_build_object('company_name',clean_name,'fee',1000,'destination','municipal_treasury'));
  insert into public.municipal_treasury(singleton,balance) values(true,0) on conflict(singleton) do nothing;
  update public.municipal_treasury set balance=balance+1000,updated_at=now() where singleton=true;
  update public.player_commercial_offices set office_type='taxi',company_name=clean_name,updated_at=now()
  where user_id=u and status='active';
  return jsonb_build_object('success',true,'replayed',false,'company_name',clean_name,'fee',1000,'balance',wallet_after,'vehicle_count',vehicle_count);
end;
$$;
revoke all on function public.register_taxi_company_wallet_v2(text,uuid,boolean) from public, anon;
grant execute on function public.register_taxi_company_wallet_v2(text,uuid,boolean) to authenticated;

create or replace function public.register_taxi_company_v1(p_company_name text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
begin
  return public.register_taxi_company_wallet_v2(p_company_name,gen_random_uuid(),true);
end;
$$;
revoke all on function public.register_taxi_company_v1(text) from public, anon;
grant execute on function public.register_taxi_company_v1(text) to authenticated;
