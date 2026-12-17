create table if not exists public.player_part_time_jobs (
  user_id uuid not null references auth.users(id) on delete cascade,
  job_id text not null check (job_id in ('store_clerk','waiter','warehouse_worker','gas_attendant','street_cleaner','construction_helper','parking_attendant','courier')),
  created_at timestamptz not null default now(),
  primary key (user_id, job_id)
);

create table if not exists public.player_part_time_task_claims (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  work_date date not null default ((now() at time zone 'UTC')::date),
  job_id text not null,
  task_id text not null,
  task_title text not null,
  hourly_rate integer not null check (hourly_rate between 50 and 100),
  duration_minutes integer not null check (duration_minutes between 1 and 120),
  reward bigint not null check (reward > 0),
  idempotency_key uuid not null unique,
  completed_at timestamptz not null default now(),
  unique (user_id, work_date, task_id)
);
create index if not exists player_part_time_task_claims_daily_idx
  on public.player_part_time_task_claims(user_id, work_date);

alter table public.player_part_time_jobs enable row level security;
alter table public.player_part_time_task_claims enable row level security;
revoke all on public.player_part_time_jobs, public.player_part_time_task_claims from anon, authenticated;
grant select on public.player_part_time_jobs, public.player_part_time_task_claims to authenticated;
drop policy if exists player_part_time_jobs_read_own on public.player_part_time_jobs;
create policy player_part_time_jobs_read_own on public.player_part_time_jobs
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists player_part_time_task_claims_read_own on public.player_part_time_task_claims;
create policy player_part_time_task_claims_read_own on public.player_part_time_task_claims
  for select to authenticated using ((select auth.uid()) = user_id);

create or replace function public.get_part_time_jobs_wallet_v1()
returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_mode text;
  v_today date := (now() at time zone 'UTC')::date;
  v_jobs jsonb;
  v_tasks jsonb;
  v_count integer;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  select mode into v_mode from public.economy_migration_control where singleton = true;
  if v_mode is distinct from 'wallet' then raise exception 'WALLET_ECONOMY_NOT_ACTIVE'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('job_id',job_id,'created_at',created_at) order by created_at),'[]'::jsonb)
    into v_jobs from public.player_part_time_jobs where user_id=v_user;
  select count(*) into v_count from public.player_part_time_task_claims
    where user_id=v_user and work_date=v_today;
  select coalesce(jsonb_agg(jsonb_build_object(
    'job_id',job_id,'task_id',task_id,'task_title',task_title,'hourly_rate',hourly_rate,
    'duration_minutes',duration_minutes,'reward',reward,'completed_at',completed_at
  ) order by completed_at desc),'[]'::jsonb)
    into v_tasks from public.player_part_time_task_claims where user_id=v_user and work_date=v_today;
  return jsonb_build_object('active_jobs',v_jobs,'completed_tasks',v_count,'daily_limit',10,
    'completed_today',v_tasks,'work_date',v_today,'resets_at',((v_today+1)::timestamp at time zone 'UTC'));
end;
$function$;

create or replace function public.part_time_job_action_wallet_v1(
  p_action text,p_job_id text,p_task_id text,p_request_id uuid
) returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_mode text;
  v_career_id text;
  v_active_count integer;
  v_today date := (now() at time zone 'UTC')::date;
  v_done_count integer;
  v_rate integer;
  v_minutes integer;
  v_reward bigint;
  v_task_title text;
  v_wallet public.player_wallets%rowtype;
  v_claim public.player_part_time_task_claims%rowtype;
  v_response jsonb;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_request_id is null then raise exception 'REQUEST_ID_REQUIRED'; end if;
  if p_action not in ('add','remove','complete') then raise exception 'INVALID_ACTION'; end if;
  if p_job_id not in ('store_clerk','waiter','warehouse_worker','gas_attendant','street_cleaner','construction_helper','parking_attendant','courier') then
    raise exception 'UNKNOWN_PART_TIME_JOB';
  end if;
  select mode into v_mode from public.economy_migration_control where singleton=true;
  if v_mode is distinct from 'wallet' then raise exception 'WALLET_ECONOMY_NOT_ACTIVE'; end if;
  select response into v_response from public.wallet_economy_requests
    where user_id=v_user and request_id=p_request_id and operation='part_time_job_action';
  if found then return v_response; end if;
  select response into v_response from public.wallet_economy_requests
    where user_id=v_user and request_id=p_request_id;
  if found then raise exception 'REQUEST_ID_REUSED'; end if;

  if p_action='add' then
    if exists(select 1 from public.player_part_time_jobs where user_id=v_user and job_id=p_job_id) then
      raise exception 'PART_TIME_JOB_ALREADY_ACTIVE';
    end if;
    select career_id into v_career_id from public.player_career_state where user_id=v_user;
    select count(*) into v_active_count from public.player_part_time_jobs where user_id=v_user;
    if v_career_id is not null and v_active_count>=1 then
      raise exception 'ONE_PART_TIME_JOB_ALLOWED_WITH_MAIN_CAREER';
    elsif v_career_id is null and v_active_count>=3 then
      raise exception 'PART_TIME_JOB_LIMIT_REACHED';
    end if;
    insert into public.player_part_time_jobs(user_id,job_id) values(v_user,p_job_id);
    v_response:=jsonb_build_object('success',true,'action','add','job_id',p_job_id);
  elsif p_action='remove' then
    delete from public.player_part_time_jobs where user_id=v_user and job_id=p_job_id;
    if not found then raise exception 'PART_TIME_JOB_NOT_ACTIVE'; end if;
    v_response:=jsonb_build_object('success',true,'action','remove','job_id',p_job_id);
  else
    if p_task_id is null then raise exception 'TASK_REQUIRED'; end if;
    if not exists(select 1 from public.player_part_time_jobs where user_id=v_user and job_id=p_job_id) then
      raise exception 'PART_TIME_JOB_NOT_ACTIVE';
    end if;
    select count(*) into v_done_count from public.player_part_time_task_claims
      where user_id=v_user and work_date=v_today;
    if v_done_count>=10 then raise exception 'DAILY_TASK_LIMIT_REACHED'; end if;
    v_rate:=case p_job_id
      when 'store_clerk' then 55 when 'waiter' then 50 when 'warehouse_worker' then 65
      when 'gas_attendant' then 60 when 'street_cleaner' then 50 when 'construction_helper' then 85
      when 'parking_attendant' then 55 when 'courier' then 100 end;
    case p_job_id||':'||p_task_id
      when 'store_clerk:serve_customers' then v_task_title:='Serve 5 customers';v_minutes:=30;
      when 'store_clerk:restock_shelves' then v_task_title:='Restock 2 shelves';v_minutes:=20;
      when 'store_clerk:organize_cooler' then v_task_title:='Organize the drinks cooler';v_minutes:=15;
      when 'store_clerk:check_inventory' then v_task_title:='Check the stock list';v_minutes:=45;
      when 'waiter:take_orders' then v_task_title:='Take 4 table orders';v_minutes:=20;
      when 'waiter:serve_meals' then v_task_title:='Serve 4 meals';v_minutes:=30;
      when 'waiter:clear_tables' then v_task_title:='Clear 5 tables';v_minutes:=15;
      when 'waiter:prepare_dining' then v_task_title:='Prepare the dining area';v_minutes:=45;
      when 'warehouse_worker:sort_packages' then v_task_title:='Sort 10 packages';v_minutes:=30;
      when 'warehouse_worker:load_goods' then v_task_title:='Load a delivery pallet';v_minutes:=45;
      when 'warehouse_worker:count_stock' then v_task_title:='Count warehouse inventory';v_minutes:=60;
      when 'warehouse_worker:prepare_dispatch' then v_task_title:='Prepare a dispatch order';v_minutes:=20;
      when 'gas_attendant:refuel_vehicles' then v_task_title:='Refuel 3 vehicles';v_minutes:=20;
      when 'gas_attendant:clean_pumps' then v_task_title:='Clean the fuel pumps';v_minutes:=15;
      when 'gas_attendant:restock_shop' then v_task_title:='Restock the station shop';v_minutes:=30;
      when 'gas_attendant:inspect_forecourt' then v_task_title:='Inspect the forecourt';v_minutes:=45;
      when 'street_cleaner:sweep_street' then v_task_title:='Sweep one street block';v_minutes:=30;
      when 'street_cleaner:empty_bins' then v_task_title:='Empty 4 public bins';v_minutes:=20;
      when 'street_cleaner:clean_bus_stop' then v_task_title:='Clean a bus stop';v_minutes:=45;
      when 'street_cleaner:collect_litter' then v_task_title:='Collect street litter';v_minutes:=15;
      when 'construction_helper:carry_materials' then v_task_title:='Carry construction materials';v_minutes:=30;
      when 'construction_helper:mix_cement' then v_task_title:='Prepare a cement mix';v_minutes:=20;
      when 'construction_helper:organize_tools' then v_task_title:='Organize worksite tools';v_minutes:=15;
      when 'construction_helper:clear_debris' then v_task_title:='Clear construction debris';v_minutes:=45;
      when 'parking_attendant:issue_tickets' then v_task_title:='Register 5 parked cars';v_minutes:=20;
      when 'parking_attendant:guide_cars' then v_task_title:='Guide 4 cars into spaces';v_minutes:=15;
      when 'parking_attendant:manage_exit' then v_task_title:='Manage the parking exit';v_minutes:=30;
      when 'parking_attendant:patrol_lot' then v_task_title:='Inspect the parking lot';v_minutes:=45;
      when 'courier:deliver_package' then v_task_title:='Deliver a package';v_minutes:=30;
      when 'courier:collect_order' then v_task_title:='Collect a store order';v_minutes:=20;
      when 'courier:confirm_delivery' then v_task_title:='Confirm a customer delivery';v_minutes:=15;
      when 'courier:return_parcels' then v_task_title:='Return undelivered parcels';v_minutes:=45;
      else raise exception 'UNKNOWN_PART_TIME_TASK';
    end case;
    if exists(select 1 from public.player_part_time_task_claims
      where user_id=v_user and work_date=v_today and task_id=p_task_id) then
      raise exception 'TASK_ALREADY_COMPLETED';
    end if;
    v_reward:=greatest(1,ceil((v_rate::numeric*v_minutes::numeric)/60)::bigint);
    select * into v_wallet from public.player_wallets where user_id=v_user for update;
    if not found then raise exception 'PLAYER_WALLET_NOT_FOUND'; end if;
    update public.player_wallets set balance=balance+v_reward,updated_at=now()
      where user_id=v_user returning * into v_wallet;
    insert into public.player_part_time_task_claims(
      user_id,work_date,job_id,task_id,task_title,hourly_rate,duration_minutes,reward,idempotency_key
    ) values(v_user,v_today,p_job_id,p_task_id,v_task_title,v_rate,v_minutes,v_reward,p_request_id)
    returning * into v_claim;
    insert into public.wallet_transactions(
      user_id,transaction_type,amount,balance_after,idempotency_key,reference_type,reference_id,metadata
    ) values(v_user,'part_time_job_reward',v_reward,v_wallet.balance,p_request_id::text,
      'part_time_job',v_claim.id::text,jsonb_build_object('job_id',p_job_id,'task_id',p_task_id,
      'task_title',v_task_title,'hourly_rate',v_rate,'duration_minutes',v_minutes));
    v_response:=jsonb_build_object('success',true,'action','complete','job_id',p_job_id,
      'task_id',p_task_id,'amount',v_reward,'balance',v_wallet.balance,'hourly_rate',v_rate,
      'duration_minutes',v_minutes,'completed_tasks',v_done_count+1);
  end if;
  insert into public.wallet_economy_requests(user_id,request_id,operation,response)
    values(v_user,p_request_id,'part_time_job_action',v_response);
  return v_response;
end;
$function$;

revoke all on function public.get_part_time_jobs_wallet_v1() from public, anon;
revoke all on function public.part_time_job_action_wallet_v1(text,text,text,uuid) from public, anon;
grant execute on function public.get_part_time_jobs_wallet_v1() to authenticated;
grant execute on function public.part_time_job_action_wallet_v1(text,text,text,uuid) to authenticated;
