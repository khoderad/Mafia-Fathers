-- Storefront job application requirements for the My Jobs > Store tab.
-- Capital is verified against the wallet but is never deducted or reserved.
-- Only the permit fee is debited, in the same transaction as business registration.

create or replace function public.register_commercial_storefront_v1(
  p_business_type text,
  p_unit_id uuid,
  p_business_name text,
  p_shop_type text default null,
  p_request_id uuid default gen_random_uuid()
) returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_user uuid := auth.uid();
  v_unit public.residential_units%rowtype;
  v_building_type text;
  v_fee bigint;
  v_wallet bigint;
  v_after bigint;
  v_key text;
  v_existing public.wallet_transactions%rowtype;
  v_office public.player_commercial_offices%rowtype;
  v_shop_id uuid;
  v_target_office_type text;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_request_id is null or p_unit_id is null then raise exception 'INVALID_REQUEST'; end if;
  if p_business_type not in ('general_shop','car_showroom','gun_shop') then raise exception 'INVALID_BUSINESS_TYPE'; end if;
  if p_business_name is null or char_length(trim(p_business_name)) not between 2 and 40 then raise exception 'INVALID_BUSINESS_NAME'; end if;
  if p_business_type='general_shop' and coalesce(p_shop_type,'') not in ('auto_accessories','mobile','jewelry','grocery') then raise exception 'INVALID_SHOP_TYPE'; end if;
  if not public.wallet_mode_active() then raise exception 'WALLET_MODE_NOT_ACTIVE'; end if;

  v_fee := case p_business_type when 'general_shop' then 1000 when 'car_showroom' then 2000 else 2000 end;
  v_target_office_type := case p_business_type when 'car_showroom' then 'car_dealer' when 'gun_shop' then 'gun_shop' else null end;
  v_key := 'storefront-registration:' || p_request_id::text;

  select * into v_existing from public.wallet_transactions where user_id=v_user and idempotency_key=v_key;
  if found then
    if v_existing.reference_id is distinct from p_unit_id::text then raise exception 'IDEMPOTENCY_KEY_REUSED'; end if;
    return jsonb_build_object('success',true,'replayed',true,'balance',v_existing.balance_after,'fee',v_fee,'business_type',p_business_type);
  end if;

  select * into v_unit from public.residential_units where id=p_unit_id for update;
  if not found or v_unit.owner_id is distinct from v_user then raise exception 'SHOP_PROPERTY_NOT_OWNED'; end if;
  if v_unit.property_use is distinct from 'shop' then raise exception 'SHOP_UNIT_REQUIRED'; end if;
  select building_type into v_building_type from public.residential_buildings where id=v_unit.building_id;
  if v_building_type is distinct from 'commercial' then raise exception 'NOT_A_COMMERCIAL_SHOP'; end if;

  if p_business_type='general_shop' then
    if exists(select 1 from public.player_general_shops where unit_id=p_unit_id) then raise exception 'SHOP_ALREADY_REGISTERED'; end if;
  else
    select * into v_office from public.player_commercial_offices where user_id=v_user for update;
    if found then
      if v_office.status <> 'active' or v_office.unit_id is distinct from p_unit_id then raise exception 'ANOTHER_COMMERCIAL_BUSINESS_ACTIVE'; end if;
      if v_office.office_type <> 'general' and v_office.office_type <> v_target_office_type then raise exception 'ANOTHER_PROFESSION_ALREADY_ACTIVE'; end if;
      if v_office.office_type = v_target_office_type then raise exception 'BUSINESS_ALREADY_REGISTERED'; end if;
    end if;
  end if;

  select balance into v_wallet from public.player_wallets where user_id=v_user for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;
  if v_wallet < v_fee then raise exception 'INSUFFICIENT_FUNDS'; end if;
  v_after := v_wallet - v_fee;
  update public.player_wallets set balance=v_after,updated_at=now() where user_id=v_user;

  insert into public.wallet_transactions(user_id,transaction_type,amount,balance_after,idempotency_key,reference_type,reference_id,metadata)
  values(v_user,'municipal_fee',-v_fee,v_after,v_key,'commercial_storefront',p_unit_id::text,
    jsonb_build_object('business_type',p_business_type,'business_name',trim(p_business_name),'fee',v_fee,'destination','municipal_treasury'));

  insert into public.municipal_treasury(singleton,balance) values(true,0) on conflict(singleton) do nothing;
  update public.municipal_treasury set balance=balance+v_fee,updated_at=now() where singleton=true;

  if p_business_type='general_shop' then
    insert into public.player_general_shops(owner_id,unit_id,shop_name,shop_type)
    values(v_user,p_unit_id,trim(p_business_name),p_shop_type) returning id into v_shop_id;
  elsif p_business_type='car_showroom' then
    if v_office.user_id is null then
      insert into public.player_commercial_offices(user_id,unit_id,office_type,status,company_name)
      values(v_user,p_unit_id,'car_dealer','active',trim(p_business_name));
    else
      update public.player_commercial_offices set office_type='car_dealer',company_name=trim(p_business_name),updated_at=now() where user_id=v_user;
    end if;
    insert into public.car_dealer_accounts(user_id) values(v_user) on conflict(user_id) do nothing;
  else
    if v_office.user_id is null then
      insert into public.player_commercial_offices(user_id,unit_id,office_type,status,company_name)
      values(v_user,p_unit_id,'gun_shop','active',trim(p_business_name));
    else
      update public.player_commercial_offices set office_type='gun_shop',company_name=trim(p_business_name),updated_at=now() where user_id=v_user;
    end if;
  end if;

  return jsonb_build_object('success',true,'replayed',false,'business_type',p_business_type,
    'business_name',trim(p_business_name),'shop_id',v_shop_id,'unit_id',p_unit_id,'fee',v_fee,'balance',v_after,
    'municipal_treasury_credit',v_fee);
end;
$function$;

create or replace function public.register_storefront_job_application_v1(
  p_business_type text,
  p_unit_id uuid,
  p_business_name text,
  p_shop_type text default null,
  p_request_id uuid default gen_random_uuid()
) returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_user uuid := auth.uid();
  v_capital bigint;
  v_fee bigint;
  v_balance bigint;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_business_type not in ('general_shop','gun_shop','car_showroom') then raise exception 'INVALID_BUSINESS_TYPE'; end if;
  v_capital := case when p_business_type='car_showroom' then 100000 else 50000 end;
  v_fee := case when p_business_type='general_shop' then 1000 else 2000 end;

  select balance into v_balance
  from public.player_wallets
  where user_id=v_user
  for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;
  if v_balance < v_capital then raise exception 'INSUFFICIENT_STARTUP_CAPITAL'; end if;
  if v_balance < v_fee then raise exception 'INSUFFICIENT_FUNDS'; end if;

  return public.register_commercial_storefront_v1(
    p_business_type,p_unit_id,p_business_name,p_shop_type,p_request_id
  );
end;
$function$;

revoke all on function public.register_storefront_job_application_v1(text,uuid,text,text,uuid) from public;
revoke all on function public.register_storefront_job_application_v1(text,uuid,text,text,uuid) from anon;
grant execute on function public.register_storefront_job_application_v1(text,uuid,text,text,uuid) to authenticated;
