-- Government jobs: add player_degrees table, add 'hospital' career support,
-- and enforce live degree + gun-shop weapon eligibility in confirm_player_career_wallet_v1.

create table if not exists public.player_degrees (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  degree_code text not null check (degree_code in ('nursing', 'officer', 'management')),
  issued_at timestamptz not null default now(),
  unique (user_id, degree_code)
);

alter table public.player_degrees enable row level security;
revoke all on public.player_degrees from anon, authenticated;
grant select on public.player_degrees to authenticated;

drop policy if exists player_degrees_read_own on public.player_degrees;
create policy player_degrees_read_own on public.player_degrees
  for select to authenticated
  using (auth.uid() = user_id);

create or replace function public.confirm_player_career_wallet_v1(
  p_career_id text,
  p_secondary_career text,
  p_request_id uuid
)
returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_mode text;
  v_save jsonb;
  v_state public.player_career_state%rowtype;
  v_existing jsonb;
  v_rank integer;
  v_criminal boolean;
  v_response jsonb;
  v_now timestamptz := now();
  v_wallet_balance bigint;
  v_part_time_count integer;
  v_required_degree text;
  v_has_degree boolean;
  v_has_weapon boolean;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_request_id is null then raise exception 'REQUEST_ID_REQUIRED'; end if;
  if p_career_id is null or p_career_id not in ('hospital','municipal','bank','police','criminal','car_dealer') then
    raise exception 'INVALID_CAREER';
  end if;
  if p_secondary_career is not null and not (p_career_id='bank' and p_secondary_career='property') then
    raise exception 'INVALID_SECONDARY_CAREER';
  end if;

  select mode into v_mode from public.economy_migration_control where singleton=true for share;
  if v_mode is distinct from 'wallet' then raise exception 'WALLET_MODE_NOT_ACTIVE'; end if;

  select response into v_existing from public.wallet_economy_requests where user_id=v_user and request_id=p_request_id;
  if found then
    if v_existing->>'operation'<>'career_confirm' then raise exception 'REQUEST_ID_REUSED'; end if;
    return v_existing;
  end if;

  select save_data into v_save from public.game_saves where user_id=v_user for update;
  if not found then raise exception 'PLAYER_SAVE_NOT_FOUND'; end if;
  if coalesce(v_save->'activeJob','null'::jsonb)<>'null'::jsonb then raise exception 'ACTIVE_JOB_IN_PROGRESS'; end if;

  insert into public.player_career_state(user_id) values(v_user) on conflict(user_id) do nothing;
  select * into v_state from public.player_career_state where user_id=v_user for update;

  select response into v_existing from public.wallet_economy_requests where user_id=v_user and request_id=p_request_id;
  if found then
    if v_existing->>'operation'<>'career_confirm' then raise exception 'REQUEST_ID_REUSED'; end if;
    return v_existing;
  end if;

  if v_state.jailed_until is not null and v_state.jailed_until>v_now then raise exception 'PLAYER_IS_IN_JAIL'; end if;

  select count(*) into v_part_time_count from public.player_part_time_jobs where user_id=v_user;
  if v_part_time_count>1 then raise exception 'PART_TIME_JOBS_MUST_BE_REDUCED_TO_ONE'; end if;

  if v_state.criminal_record and p_career_id not in ('criminal','car_dealer') then
    raise exception 'CRIMINAL_RECORD_BLOCKS_GOVERNMENT_CAREER';
  end if;

  v_required_degree := case p_career_id
    when 'hospital' then 'nursing'
    when 'police' then 'officer'
    when 'municipal' then 'management'
    when 'bank' then 'management'
    else null
  end;

  if v_required_degree is not null then
    select exists(
      select 1 from public.player_degrees
      where user_id = v_user and degree_code = v_required_degree
    ) into v_has_degree;
    if not coalesce(v_has_degree, false) then
      raise exception 'DEGREE_REQUIRED';
    end if;
  end if;

  if p_career_id = 'police' then
    select exists(
      select 1 from public.wallet_transactions
      where user_id = v_user and reference_type = 'gun_shop_purchase'
    ) into v_has_weapon;
    if not coalesce(v_has_weapon, false) then
      raise exception 'WEAPON_REQUIRED';
    end if;
  end if;

  if p_career_id='car_dealer' then
    select balance into v_wallet_balance from public.player_wallets where user_id=v_user for update;
    if not found or v_wallet_balance<5000 then raise exception 'CAR_DEALER_REQUIRES_5000_CASH'; end if;
  end if;

  v_rank:=case when v_state.career_id=p_career_id then v_state.career_rank when p_career_id='criminal' then 1 else 0 end;
  v_criminal:=v_state.criminal_record or p_career_id='criminal';

  update public.player_career_state
  set career_id=p_career_id,career_rank=v_rank,secondary_career=p_secondary_career,
      criminal_record=v_criminal,
      next_pay_at=case when p_career_id in ('hospital','municipal','bank','police') then v_now else null end,
      updated_at=v_now
  where user_id=v_user;

  update public.game_saves
  set save_data=jsonb_set(
      jsonb_set(
        jsonb_set(
          jsonb_set(coalesce(save_data,'{}'::jsonb),'{career}',jsonb_build_object('id',p_career_id,'rank',v_rank),true),
          '{secondaryCareer}',coalesce(to_jsonb(p_secondary_career),'null'::jsonb),true
        ),
        '{careerPayAt}',to_jsonb(floor(extract(epoch from v_now)*1000)::bigint),true
      ),
      '{criminalRecord}',to_jsonb(v_criminal),true
    ),
    updated_at=v_now
  where user_id=v_user;

  v_response:=jsonb_build_object('success',true,'operation','career_confirm','career_id',p_career_id,
    'career_rank',v_rank,'secondary_career',p_secondary_career,'criminal_record',v_criminal,
    'next_pay_at',case when p_career_id in ('hospital','municipal','bank','police') then v_now else null end);

  insert into public.wallet_economy_requests(user_id,request_id,operation,response)
  values(v_user,p_request_id,'career_confirm',v_response);

  return v_response;
end;
$function$;
