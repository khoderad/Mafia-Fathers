-- Store & Gun Shop job registration (My Job -> Store tab)
-- Adds player_store_jobs table, extends wallet_economy_requests operation check,
-- and creates atomic register_store_job_wallet_v1 RPC:
--   - Regular store: vacant 'shop'/'commercial' unit + $50,000 capital check (not deducted) + $1,000 license fee (deducted)
--   - Gun shop: vacant 'gun_shop' unit + $50,000 capital check (not deducted) + $2,000 license fee (deducted)

alter table public.wallet_economy_requests drop constraint if exists wallet_economy_requests_operation_check;
alter table public.wallet_economy_requests add constraint wallet_economy_requests_operation_check check (
  operation = any (array[
    'property_purchase','property_sale','residential_rent','career_salary','passive_income','career_confirm',
    'complete_job_task','property_mutation','start_crime_operation','resolve_crime_operation','mutate_family_crew',
    'start_regular_job','resolve_regular_job','territory_action','family_battle_action','car_dealer_purchase',
    'car_dealer_sale','part_time_job_action','store_job_register'
  ]::text[])
);

create table if not exists public.player_store_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  store_type text not null check (store_type in ('regular_store', 'gun_shop')),
  store_name text not null check (char_length(trim(store_name)) between 2 and 48),
  category text check (
    (store_type = 'regular_store' and category in ('jewelry', 'mobile', 'fashion', 'auto_parts', 'grocery'))
    or (store_type = 'gun_shop' and category is null)
  ),
  unit_id uuid not null unique references public.residential_units(id) on delete restrict,
  license_fee bigint not null check (license_fee > 0),
  status text not null default 'active' check (status in ('active', 'suspended', 'closed')),
  created_at timestamptz not null default now()
);

create index if not exists player_store_jobs_user_idx on public.player_store_jobs (user_id, created_at desc);

alter table public.player_store_jobs enable row level security;
revoke all on public.player_store_jobs from anon, authenticated;
grant select on public.player_store_jobs to authenticated;

drop policy if exists player_store_jobs_read on public.player_store_jobs;
create policy player_store_jobs_read on public.player_store_jobs
  for select to authenticated
  using (user_id = auth.uid() or public.is_city_admin());

create or replace function public.register_store_job_wallet_v1(
  p_store_type text,
  p_store_name text,
  p_category text,
  p_unit_id uuid,
  p_request_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_name text := trim(coalesce(p_store_name, ''));
  v_cat text := nullif(trim(coalesce(p_category, '')), '');
  v_fee bigint;
  v_required_capital bigint := 50000;
  v_existing jsonb;
  v_unit record;
  v_bldg record;
  v_wallet public.player_wallets%rowtype;
  v_new_balance bigint;
  v_store_row public.player_store_jobs%rowtype;
  v_is_gun_unit boolean := false;
  v_response jsonb;
  v_username text;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_request_id is null then raise exception 'REQUEST_ID_REQUIRED'; end if;
  if p_store_type not in ('regular_store', 'gun_shop') then raise exception 'INVALID_STORE_TYPE'; end if;
  if char_length(v_name) < 2 or char_length(v_name) > 48 then raise exception 'INVALID_STORE_NAME'; end if;

  if p_store_type = 'regular_store' then
    if v_cat is null or v_cat not in ('jewelry', 'mobile', 'fashion', 'auto_parts', 'grocery') then
      raise exception 'INVALID_STORE_CATEGORY';
    end if;
    v_fee := 1000;
  else
    v_cat := null;
    v_fee := 2000;
  end if;

  if p_unit_id is null then raise exception 'UNIT_REQUIRED'; end if;

  select response into v_existing
  from public.wallet_economy_requests
  where user_id = v_user and request_id = p_request_id;
  if found then
    if v_existing->>'operation' <> 'store_job_register' then raise exception 'REQUEST_ID_REUSED'; end if;
    return v_existing;
  end if;

  -- Lock & verify owned vacant unit matches store type.
  select id, building_id, owner_id, property_use, business_label
  into v_unit
  from public.residential_units
  where id = p_unit_id
  for update;

  if not found or v_unit.owner_id is distinct from v_user then
    raise exception 'UNIT_NOT_OWNED';
  end if;

  if exists (select 1 from public.player_store_jobs where unit_id = p_unit_id)
     or nullif(trim(coalesce(v_unit.business_label, '')), '') is not null then
    raise exception 'UNIT_NOT_VACANT';
  end if;

  select name, building_type into v_bldg
  from public.residential_buildings
  where id = v_unit.building_id;

  v_is_gun_unit := (
    coalesce(v_unit.property_use, '') = 'gun_shop'
    or lower(coalesce(v_bldg.building_type, '')) in ('gunshop', 'gun_shop')
    or lower(coalesce(v_bldg.name, '')) like '%gun%'
    or coalesce(v_bldg.name, '') like '%گان%'
  );

  if p_store_type = 'gun_shop' then
    if not v_is_gun_unit then raise exception 'GUN_SHOP_UNIT_REQUIRED'; end if;
  else
    if v_is_gun_unit or coalesce(v_unit.property_use, '') not in ('shop', 'commercial') then
      raise exception 'SHOP_UNIT_REQUIRED';
    end if;
  end if;

  -- Lock wallet: check $50,000 capital (inquiry only, NOT deducted) and deduct ONLY license fee.
  select * into v_wallet from public.player_wallets where user_id = v_user for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;
  if v_wallet.balance < v_required_capital then
    raise exception 'CAPITAL_REQUIREMENT_NOT_MET';
  end if;
  if v_wallet.balance < v_fee then
    raise exception 'NOT_ENOUGH_CASH';
  end if;

  v_new_balance := v_wallet.balance - v_fee;
  update public.player_wallets
  set balance = v_new_balance, updated_at = now()
  where user_id = v_user;

  insert into public.player_store_jobs (user_id, store_type, store_name, category, unit_id, license_fee)
  values (v_user, p_store_type, v_name, v_cat, p_unit_id, v_fee)
  returning * into v_store_row;

  update public.residential_units
  set business_label = v_name
  where id = p_unit_id;

  insert into public.wallet_transactions (
    user_id, transaction_type, amount, balance_after, idempotency_key, reference_type, reference_id, metadata
  ) values (
    v_user, 'municipal_fee', -v_fee, v_new_balance, p_request_id::text,
    'store_license', v_store_row.id::text,
    jsonb_build_object('store_type', p_store_type, 'store_name', v_name, 'category', v_cat, 'unit_id', p_unit_id)
  );

  -- Append game log if game_logs table exists.
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'game_logs') then
    select username into v_username from public.profiles where id = v_user;
    insert into public.game_logs (actor_user_id, actor_name, event_type, summary, metadata)
    values (
      v_user,
      coalesce(v_username, 'PLAYER'),
      'job_register',
      format('بازیکن %s شغل %s (%s) را ثبت کرد.', coalesce(v_username, 'PLAYER'), case when p_store_type='gun_shop' then 'گان شاپ' else 'فروشگاه' end, v_name),
      jsonb_build_object('store_type', p_store_type, 'category', v_cat, 'license_fee', v_fee)
    );
  end if;

  v_response := jsonb_build_object(
    'success', true,
    'operation', 'store_job_register',
    'store_job_id', v_store_row.id,
    'store_type', p_store_type,
    'store_name', v_name,
    'category', v_cat,
    'unit_id', p_unit_id,
    'license_fee', v_fee,
    'balance', v_new_balance
  );

  insert into public.wallet_economy_requests (user_id, request_id, operation, response)
  values (v_user, p_request_id, 'store_job_register', v_response);

  return v_response;
end;
$function$;

revoke all on function public.register_store_job_wallet_v1(text, text, text, uuid, uuid) from public, anon;
grant execute on function public.register_store_job_wallet_v1(text, text, text, uuid, uuid) to authenticated;
