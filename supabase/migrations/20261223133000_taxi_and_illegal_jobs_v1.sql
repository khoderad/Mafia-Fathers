-- Taxi Company (Tab 3) and Illegal Jobs (Tab 4) registration
-- Extends wallet_economy_requests_operation_check, adds player_taxi_companies and player_illegal_jobs tables,
-- and creates atomic RPCs:
--   - register_taxi_job_wallet_v1 (vacant taxi unit + >=5 vehicles + valid driving license + $1,000 fee deducted)
--   - register_illegal_job_v1 (thief / arms_dealer / drug_smuggler with level 1..3 progression)

alter table public.wallet_economy_requests drop constraint if exists wallet_economy_requests_operation_check;
alter table public.wallet_economy_requests add constraint wallet_economy_requests_operation_check check (
  operation = any (array[
    'property_purchase','property_sale','residential_rent','career_salary','passive_income','career_confirm',
    'complete_job_task','property_mutation','start_crime_operation','resolve_crime_operation','mutate_family_crew',
    'start_regular_job','resolve_regular_job','territory_action','family_battle_action','car_dealer_purchase',
    'car_dealer_sale','part_time_job_action','store_job_register','taxi_job_register','illegal_job_register'
  ]::text[])
);

-- ============================================================================
-- 1. Taxi Companies
-- ============================================================================
create table if not exists public.player_taxi_companies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  company_name text not null check (char_length(trim(company_name)) between 2 and 48),
  unit_id uuid not null unique references public.residential_units(id) on delete restrict,
  license_fee bigint not null default 1000 check (license_fee > 0),
  status text not null default 'active' check (status in ('active', 'suspended', 'closed')),
  created_at timestamptz not null default now()
);

create index if not exists player_taxi_companies_user_idx on public.player_taxi_companies (user_id, created_at desc);

alter table public.player_taxi_companies enable row level security;
revoke all on public.player_taxi_companies from anon, authenticated;
grant select on public.player_taxi_companies to authenticated;

drop policy if exists player_taxi_companies_read on public.player_taxi_companies;
create policy player_taxi_companies_read on public.player_taxi_companies
  for select to authenticated
  using (user_id = auth.uid() or public.is_city_admin());

create or replace function public.register_taxi_job_wallet_v1(
  p_company_name text,
  p_unit_id uuid,
  p_request_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_name text := trim(coalesce(p_company_name, ''));
  v_fee bigint := 1000;
  v_min_vehicles integer := 5;
  v_vehicle_count integer := 0;
  v_has_license boolean := false;
  v_existing jsonb;
  v_unit record;
  v_bldg record;
  v_is_taxi_unit boolean := false;
  v_wallet public.player_wallets%rowtype;
  v_new_balance bigint;
  v_row public.player_taxi_companies%rowtype;
  v_response jsonb;
  v_username text;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_request_id is null then raise exception 'REQUEST_ID_REQUIRED'; end if;
  if char_length(v_name) < 2 or char_length(v_name) > 48 then raise exception 'INVALID_COMPANY_NAME'; end if;
  if p_unit_id is null then raise exception 'UNIT_REQUIRED'; end if;

  select response into v_existing
  from public.wallet_economy_requests
  where user_id = v_user and request_id = p_request_id;
  if found then
    if v_existing->>'operation' <> 'taxi_job_register' then raise exception 'REQUEST_ID_REUSED'; end if;
    return v_existing;
  end if;

  -- Verify owned vacant Taxi building unit
  select id, building_id, owner_id, property_use, business_label
  into v_unit
  from public.residential_units
  where id = p_unit_id
  for update;

  if not found or v_unit.owner_id is distinct from v_user then
    raise exception 'UNIT_NOT_OWNED';
  end if;

  if nullif(trim(coalesce(v_unit.business_label, '')), '') is not null
     or exists (select 1 from public.player_taxi_companies where unit_id = p_unit_id)
     or (
       exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'player_store_jobs')
       and exists (select 1 from public.player_store_jobs where unit_id = p_unit_id)
     ) then
    raise exception 'UNIT_NOT_VACANT';
  end if;

  select name, building_type into v_bldg
  from public.residential_buildings
  where id = v_unit.building_id;

  v_is_taxi_unit := (
    lower(coalesce(v_unit.property_use, '')) in ('taxi', 'taxi_office')
    or lower(coalesce(v_bldg.building_type, '')) in ('taxi', 'taxi_office')
    or lower(coalesce(v_bldg.name, '')) like '%taxi%'
    or coalesce(v_bldg.name, '') like '%تاکسی%'
  );

  if not v_is_taxi_unit then
    raise exception 'TAXI_UNIT_REQUIRED';
  end if;

  -- Verify minimum 5 owned vehicles
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'player_vehicles') then
    select count(*) into v_vehicle_count
    from public.player_vehicles
    where owner_id = v_user;
  else
    raise exception 'VEHICLES_DB_PENDING';
  end if;

  if v_vehicle_count < v_min_vehicles then
    raise exception 'MIN_VEHICLES_NOT_MET';
  end if;

  -- Verify valid driving license in player_certificates
  if not exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'player_certificates') then
    raise exception 'CERTIFICATES_DB_PENDING';
  end if;

  select exists (
    select 1
    from public.player_certificates c
    where c.user_id = v_user
      and c.is_valid = true
      and (
        lower(coalesce(c.certificate_name, '')) like '%driv%'
        or lower(coalesce(c.certificate_name, '')) like '%license%'
        or coalesce(c.certificate_name, '') like '%رانندگی%'
        or coalesce(c.certificate_name, '') like '%گواهینامه%'
      )
  ) into v_has_license;

  if not v_has_license then
    raise exception 'DRIVING_LICENSE_REQUIRED';
  end if;

  -- Deduct $1,000 license fee atomically
  select * into v_wallet from public.player_wallets where user_id = v_user for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;
  if v_wallet.balance < v_fee then
    raise exception 'NOT_ENOUGH_CASH';
  end if;

  v_new_balance := v_wallet.balance - v_fee;
  update public.player_wallets
  set balance = v_new_balance, updated_at = now()
  where user_id = v_user;

  insert into public.player_taxi_companies (user_id, company_name, unit_id, license_fee)
  values (v_user, v_name, p_unit_id, v_fee)
  returning * into v_row;

  update public.residential_units
  set business_label = v_name
  where id = p_unit_id;

  insert into public.wallet_transactions (
    user_id, transaction_type, amount, balance_after, idempotency_key, reference_type, reference_id, metadata
  ) values (
    v_user, 'municipal_fee', -v_fee, v_new_balance, p_request_id::text,
    'taxi_license', v_row.id::text,
    jsonb_build_object('company_name', v_name, 'unit_id', p_unit_id, 'vehicle_count', v_vehicle_count)
  );

  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'game_logs') then
    select username into v_username from public.profiles where id = v_user;
    insert into public.game_logs (actor_user_id, actor_name, event_type, summary, metadata)
    values (
      v_user,
      coalesce(v_username, 'PLAYER'),
      'job_register',
      format('بازیکن %s شرکت تاکسیرانی (%s) را ثبت کرد.', coalesce(v_username, 'PLAYER'), v_name),
      jsonb_build_object('job_type', 'taxi_company', 'company_name', v_name, 'license_fee', v_fee)
    );
  end if;

  v_response := jsonb_build_object(
    'success', true,
    'operation', 'taxi_job_register',
    'company_id', v_row.id,
    'company_name', v_name,
    'unit_id', p_unit_id,
    'license_fee', v_fee,
    'balance', v_new_balance
  );

  insert into public.wallet_economy_requests (user_id, request_id, operation, response)
  values (v_user, p_request_id, 'taxi_job_register', v_response);

  return v_response;
end;
$function$;

revoke all on function public.register_taxi_job_wallet_v1(text, uuid, uuid) from public, anon;
grant execute on function public.register_taxi_job_wallet_v1(text, uuid, uuid) to authenticated;

-- ============================================================================
-- 2. Illegal Jobs (Thief, Arms Dealer, Drug Smuggler)
-- ============================================================================
create table if not exists public.player_illegal_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  job_type text not null check (job_type in ('thief', 'arms_dealer', 'drug_smuggler')),
  job_level smallint not null default 1 check (job_level between 1 and 3),
  completed_tasks integer not null default 0 check (completed_tasks >= 0),
  arrests_count integer not null default 0 check (arrests_count >= 0),
  status text not null default 'active' check (status in ('active', 'suspended')),
  accepted_terms_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists player_illegal_jobs_type_idx on public.player_illegal_jobs (job_type, status);

alter table public.player_illegal_jobs enable row level security;
revoke all on public.player_illegal_jobs from anon, authenticated;
grant select on public.player_illegal_jobs to authenticated;

drop policy if exists player_illegal_jobs_read on public.player_illegal_jobs;
create policy player_illegal_jobs_read on public.player_illegal_jobs
  for select to authenticated
  using (user_id = auth.uid() or public.is_city_admin());

create or replace function public.register_illegal_job_v1(
  p_job_type text,
  p_accepted_terms boolean,
  p_request_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_existing jsonb;
  v_row public.player_illegal_jobs%rowtype;
  v_prev_type text;
  v_response jsonb;
  v_username text;
  v_job_fa text;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_request_id is null then raise exception 'REQUEST_ID_REQUIRED'; end if;
  if coalesce(p_accepted_terms, false) is not true then raise exception 'TERMS_REQUIRED'; end if;
  if p_job_type not in ('thief', 'arms_dealer', 'drug_smuggler') then raise exception 'INVALID_ILLEGAL_JOB'; end if;

  select response into v_existing
  from public.wallet_economy_requests
  where user_id = v_user and request_id = p_request_id;
  if found then
    if v_existing->>'operation' <> 'illegal_job_register' then raise exception 'REQUEST_ID_REUSED'; end if;
    return v_existing;
  end if;

  select job_type into v_prev_type
  from public.player_illegal_jobs
  where user_id = v_user;

  insert into public.player_illegal_jobs (user_id, job_type, job_level, status, accepted_terms_at, updated_at)
  values (v_user, p_job_type, 1, 'active', now(), now())
  on conflict (user_id) do update
    set job_type = excluded.job_type,
        job_level = case when public.player_illegal_jobs.job_type = excluded.job_type then public.player_illegal_jobs.job_level else 1 end,
        completed_tasks = case when public.player_illegal_jobs.job_type = excluded.job_type then public.player_illegal_jobs.completed_tasks else 0 end,
        status = 'active',
        accepted_terms_at = now(),
        updated_at = now()
  returning * into v_row;

  v_job_fa := case p_job_type
    when 'thief' then 'سارق'
    when 'arms_dealer' then 'فروش اسلحه'
    else 'قاچاق مواد مخدر'
  end;

  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'game_logs') then
    select username into v_username from public.profiles where id = v_user;
    insert into public.game_logs (actor_user_id, actor_name, event_type, summary, metadata)
    values (
      v_user,
      coalesce(v_username, 'PLAYER'),
      'job_register',
      format('بازیکن %s شغل غیرقانونی (%s) را ثبت کرد.', coalesce(v_username, 'PLAYER'), v_job_fa),
      jsonb_build_object('job_type', p_job_type, 'previous_job_type', v_prev_type)
    );
  end if;

  v_response := jsonb_build_object(
    'success', true,
    'operation', 'illegal_job_register',
    'illegal_job_id', v_row.id,
    'job_type', v_row.job_type,
    'job_level', v_row.job_level,
    'status', v_row.status
  );

  insert into public.wallet_economy_requests (user_id, request_id, operation, response)
  values (v_user, p_request_id, 'illegal_job_register', v_response);

  return v_response;
end;
$function$;

revoke all on function public.register_illegal_job_v1(text, boolean, uuid) from public, anon;
grant execute on function public.register_illegal_job_v1(text, boolean, uuid) to authenticated;
