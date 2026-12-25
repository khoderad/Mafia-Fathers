-- Nexora City | Global Chat Social Hub: Families Directory, Join Requests & Wealth Leaderboard
-- Strictly non-destructive & compatible with existing tables and accept_family_join_request(uuid).
-- Wealth rule: Total real net worth (cash + bank + current property value + condition-adjusted vehicles
-- + active business equity), STRICTLY EXCLUDING ALL safe contents (safe_balance & player_jewelry_items).

-- ============================================================================
-- 1. Safely extend public.families with level, capacity, active flag & logo
-- ============================================================================
alter table public.families
  add column if not exists family_level integer not null default 1 check (family_level between 1 and 20),
  add column if not exists member_capacity integer not null default 15 check (member_capacity >= 5),
  add column if not exists is_active boolean not null default true,
  add column if not exists logo_url text;

-- ============================================================================
-- 2. Reuse/Extend public.family_join_requests (compatible with existing DB)
-- ============================================================================
create table if not exists public.family_join_requests (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected', 'cancelled')),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.family_join_requests
  add column if not exists user_id uuid,
  add column if not exists reviewed_by uuid references auth.users(id) on delete set null,
  add column if not exists reviewed_at timestamptz,
  add column if not exists updated_at timestamptz not null default now();

-- Backward compatibility: the existing production table uses requester_id.
-- Keep both columns synchronized so legacy accept_family_join_request(uuid)
-- and the new social-hub RPCs can coexist.
update public.family_join_requests
set user_id = requester_id
where user_id is null and requester_id is not null;

do $
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.family_join_requests'::regclass
      and conname = 'family_join_requests_user_id_fkey'
  ) then
    alter table public.family_join_requests
      add constraint family_join_requests_user_id_fkey
      foreign key (user_id) references auth.users(id) on delete cascade;
  end if;
end $;

create or replace function public._sync_family_join_request_user_columns_v1()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if TG_OP = 'INSERT' then
    NEW.user_id := coalesce(NEW.user_id, NEW.requester_id);
    NEW.requester_id := coalesce(NEW.requester_id, NEW.user_id);
  elsif NEW.user_id is distinct from OLD.user_id then
    NEW.requester_id := NEW.user_id;
  elsif NEW.requester_id is distinct from OLD.requester_id then
    NEW.user_id := NEW.requester_id;
  end if;
  return NEW;
end;
$function$;

drop trigger if exists trg_sync_family_join_request_user_columns on public.family_join_requests;
create trigger trg_sync_family_join_request_user_columns
  before insert or update of user_id, requester_id on public.family_join_requests
  for each row execute function public._sync_family_join_request_user_columns_v1();

-- Ensure status constraint includes 'cancelled' and 'rejected'
do $$
declare
  v_con record;
begin
  for v_con in
    select c.conname
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public' and t.relname = 'family_join_requests' and c.contype = 'c'
      and pg_get_constraintdef(c.oid) ilike '%status%'
  loop
    execute format('alter table public.family_join_requests drop constraint if exists %I', v_con.conname);
  end loop;
end $$;

alter table public.family_join_requests
  add constraint family_join_requests_status_check
  check (status in ('pending', 'accepted', 'rejected', 'cancelled'));

create unique index if not exists family_join_requests_one_pending_uidx
  on public.family_join_requests (user_id, family_id)
  where status = 'pending';

create index if not exists family_join_requests_family_status_idx
  on public.family_join_requests (family_id, status, created_at desc);

create index if not exists family_join_requests_user_cooldown_idx
  on public.family_join_requests (user_id, family_id, status, reviewed_at desc);

alter table public.family_join_requests enable row level security;
revoke all on public.family_join_requests from anon, authenticated;
grant select on public.family_join_requests to authenticated;

drop policy if exists family_join_requests_read on public.family_join_requests;
create policy family_join_requests_read on public.family_join_requests
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.family_memberships fm
      where fm.user_id = (select auth.uid()) and fm.family_id = family_join_requests.family_id
    )
    or public.is_city_admin()
  );

-- ============================================================================
-- 3. Public Aggregated Wealth Leaderboard Table (NO private cash/bank/safe!)
-- ============================================================================
create table if not exists public.player_wealth_rankings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null default 'PLAYER',
  avatar_url text,
  net_worth bigint not null default 0,
  properties_count integer not null default 0,
  vehicles_count integer not null default 0,
  businesses_count integer not null default 0,
  updated_at timestamptz not null default now()
);

create index if not exists player_wealth_rankings_worth_idx
  on public.player_wealth_rankings (net_worth desc, username asc);

alter table public.player_wealth_rankings enable row level security;
revoke all on public.player_wealth_rankings from anon, authenticated;
grant select on public.player_wealth_rankings to authenticated;

drop policy if exists player_wealth_rankings_read on public.player_wealth_rankings;
create policy player_wealth_rankings_read on public.player_wealth_rankings
  for select to authenticated
  using (true);

-- ============================================================================
-- 4. Core Private Helper: Recompute one player's TRUE net worth
--    STRICTLY EXCLUDES player_wallets.safe_balance AND player_jewelry_items!
-- ============================================================================
create or replace function public._recompute_player_wealth_v1(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_username text := 'PLAYER';
  v_avatar text := null;
  v_cash bigint := 0;
  v_bank bigint := 0;
  v_props_val bigint := 0;
  v_props_cnt integer := 0;
  v_veh_val bigint := 0;
  v_veh_cnt integer := 0;
  v_biz_val bigint := 0;
  v_biz_cnt integer := 0;
  v_store_cnt integer := 0;
  v_taxi_cnt integer := 0;
  v_realtor_cnt integer := 0;
  v_total bigint := 0;
begin
  if p_user_id is null then return; end if;

  select coalesce(nullif(trim(username), ''), 'PLAYER'), avatar_url
    into v_username, v_avatar
  from public.profiles
  where id = p_user_id;

  if not found then return; end if;

  -- 1 & 2. Cash wallet + Bank account balance (STRICTLY EXCLUDING safe_balance!)
  if to_regclass('public.player_wallets') is not null then
    select coalesce(balance, 0), coalesce(bank_account_balance, 0)
      into v_cash, v_bank
    from public.player_wallets
    where user_id = p_user_id;
  end if;

  -- 3. Owned properties (current listing value if listed, else DB unit value)
  if to_regclass('public.residential_units') is not null then
    select
      count(*)::int,
      coalesce(sum(greatest(0, coalesce(for_sale_price, price, 0))), 0)::bigint
      into v_props_cnt, v_props_val
    from public.residential_units
    where owner_id = p_user_id;
  end if;

  -- 4. Owned vehicles (condition-adjusted current market value)
  if to_regclass('public.player_vehicles') is not null then
    select
      count(*)::int,
      coalesce(sum(
        round(greatest(0, coalesce(base_price, 0))::numeric *
          greatest(0.4, least(1.0, coalesce(condition_percent, 100)::numeric / 100.0)))
      ), 0)::bigint
      into v_veh_cnt, v_veh_val
    from public.player_vehicles
    where owner_id = p_user_id
      and coalesce(status, 'parked') <> 'sold';
  end if;

  -- 5. Active businesses equity (without double-counting underlying property deed)
  if to_regclass('public.player_store_jobs') is not null then
    select
      count(*)::int,
      coalesce(sum(greatest(0, coalesce(license_fee, 1000)) * 2), 0)::bigint
      into v_store_cnt, v_biz_val
    from public.player_store_jobs
    where user_id = p_user_id and status = 'active';
  end if;

  if to_regclass('public.player_taxi_companies') is not null then
    declare v_t_val bigint := 0;
    begin
      select count(*)::int, coalesce(sum(greatest(0, coalesce(license_fee, 1000)) * 2), 0)::bigint
        into v_taxi_cnt, v_t_val
      from public.player_taxi_companies
      where user_id = p_user_id and status = 'active';
      v_biz_val := v_biz_val + v_t_val;
    end;
  end if;

  if to_regclass('public.player_realtor_units') is not null then
    declare v_r_val bigint := 0;
    begin
      select count(*)::int, coalesce(sum(5000 + greatest(0, coalesce(level, 1) - 1) * 3000), 0)::bigint
        into v_realtor_cnt, v_r_val
      from public.player_realtor_units
      where user_id = p_user_id and status = 'active';
      v_biz_val := v_biz_val + v_r_val;
    end;
  elsif to_regclass('public.player_realtors') is not null then
    declare v_r_val bigint := 0;
    begin
      select count(*)::int, coalesce(sum(5000), 0)::bigint
        into v_realtor_cnt, v_r_val
      from public.player_realtors
      where user_id = p_user_id and status = 'active';
      v_biz_val := v_biz_val + v_r_val;
    end;
  end if;

  -- Add active commercial operating equity from residential_units (level/daily_income bonus)
  if to_regclass('public.residential_units') is not null then
    declare v_op_val bigint := 0;
    begin
      select coalesce(sum(greatest(0, coalesce(daily_income, 0)) * 5), 0)::bigint
        into v_op_val
      from public.residential_units
      where owner_id = p_user_id and business_status = 'active';
      v_biz_val := v_biz_val + v_op_val;
    end;
  end if;

  v_biz_cnt := v_store_cnt + v_taxi_cnt + v_realtor_cnt;
  v_total := greatest(0, v_cash + v_bank + v_props_val + v_veh_val + v_biz_val);

  insert into public.player_wealth_rankings (
    user_id, username, avatar_url, net_worth,
    properties_count, vehicles_count, businesses_count, updated_at
  ) values (
    p_user_id, v_username, v_avatar, v_total,
    v_props_cnt, v_veh_cnt, v_biz_cnt, now()
  )
  on conflict (user_id) do update set
    username = excluded.username,
    avatar_url = excluded.avatar_url,
    net_worth = excluded.net_worth,
    properties_count = excluded.properties_count,
    vehicles_count = excluded.vehicles_count,
    businesses_count = excluded.businesses_count,
    updated_at = now();
end;
$function$;
revoke all on function public._recompute_player_wealth_v1(uuid) from public, anon, authenticated;

-- ============================================================================
-- 5. Automatic Triggers to keep rankings fresh on real asset mutations
-- ============================================================================
create or replace function public._trg_wealth_wallets_v1()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if TG_OP = 'UPDATE' and
     OLD.balance is not distinct from NEW.balance and
     OLD.bank_account_balance is not distinct from NEW.bank_account_balance then
    -- Safe-only mutations (safe_balance) deliberately do NOT affect wealth rank!
    return NEW;
  end if;
  perform public._recompute_player_wealth_v1(coalesce(NEW.user_id, OLD.user_id));
  return coalesce(NEW, OLD);
end;
$function$;
revoke all on function public._trg_wealth_wallets_v1() from public, anon, authenticated;

create or replace function public._trg_wealth_owner_change_v1()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if TG_OP in ('UPDATE', 'DELETE') and OLD.owner_id is not null then
    perform public._recompute_player_wealth_v1(OLD.owner_id);
  end if;
  if TG_OP in ('INSERT', 'UPDATE') and NEW.owner_id is not null
     and (TG_OP = 'INSERT' or NEW.owner_id is distinct from OLD.owner_id) then
    perform public._recompute_player_wealth_v1(NEW.owner_id);
  end if;
  return coalesce(NEW, OLD);
end;
$function$;
revoke all on function public._trg_wealth_owner_change_v1() from public, anon, authenticated;

create or replace function public._trg_wealth_user_change_v1()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if TG_OP in ('UPDATE', 'DELETE') and OLD.user_id is not null then
    perform public._recompute_player_wealth_v1(OLD.user_id);
  end if;
  if TG_OP in ('INSERT', 'UPDATE') and NEW.user_id is not null
     and (TG_OP = 'INSERT' or NEW.user_id is distinct from OLD.user_id) then
    perform public._recompute_player_wealth_v1(NEW.user_id);
  end if;
  return coalesce(NEW, OLD);
end;
$function$;
revoke all on function public._trg_wealth_user_change_v1() from public, anon, authenticated;

do $$
begin
  if to_regclass('public.player_wallets') is not null then
    drop trigger if exists trg_wealth_player_wallets on public.player_wallets;
    create trigger trg_wealth_player_wallets
      after insert or update of balance, bank_account_balance or delete on public.player_wallets
      for each row execute function public._trg_wealth_wallets_v1();
  end if;

  if to_regclass('public.residential_units') is not null then
    drop trigger if exists trg_wealth_residential_units on public.residential_units;
    create trigger trg_wealth_residential_units
      after insert or update of owner_id, price, for_sale_price, business_status, daily_income or delete on public.residential_units
      for each row execute function public._trg_wealth_owner_change_v1();
  end if;

  if to_regclass('public.player_vehicles') is not null then
    drop trigger if exists trg_wealth_player_vehicles on public.player_vehicles;
    create trigger trg_wealth_player_vehicles
      after insert or update of owner_id, base_price, condition_percent, status or delete on public.player_vehicles
      for each row execute function public._trg_wealth_owner_change_v1();
  end if;

  if to_regclass('public.player_store_jobs') is not null then
    drop trigger if exists trg_wealth_store_jobs on public.player_store_jobs;
    create trigger trg_wealth_store_jobs
      after insert or update of user_id, status, license_fee or delete on public.player_store_jobs
      for each row execute function public._trg_wealth_user_change_v1();
  end if;

  if to_regclass('public.player_taxi_companies') is not null then
    drop trigger if exists trg_wealth_taxi_companies on public.player_taxi_companies;
    create trigger trg_wealth_taxi_companies
      after insert or update of user_id, status, license_fee or delete on public.player_taxi_companies
      for each row execute function public._trg_wealth_user_change_v1();
  end if;

  if to_regclass('public.player_realtor_units') is not null then
    drop trigger if exists trg_wealth_realtor_units on public.player_realtor_units;
    create trigger trg_wealth_realtor_units
      after insert or update of user_id, status, level or delete on public.player_realtor_units
      for each row execute function public._trg_wealth_user_change_v1();
  end if;
end $$;

-- Initial backfill for existing players (non-destructive)
do $$
declare r record;
begin
  for r in select id from public.profiles limit 5000 loop
    perform public._recompute_player_wealth_v1(r.id);
  end loop;
end $$;

-- ============================================================================
-- 6. RPC: List & Search Families Directory (sorted by total family wealth)
-- ============================================================================
create or replace function public.list_families_directory_v1(
  p_search text default '',
  p_illegal_only boolean default false
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_q text := lower(trim(coalesce(p_search, '')));
  v_my_family uuid;
  v_result jsonb := '[]'::jsonb;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;

  select family_id into v_my_family
  from public.family_memberships
  where user_id = v_user
  limit 1;

  with fam_stats as (
    select
      f.id,
      f.name,
      f.motto,
      f.logo_url,
      f.header_bg_url,
      f.leader_id,
      coalesce(lp.username, 'PLAYER') as leader_username,
      coalesce(f.family_level, 1) as family_level,
      greatest(5, coalesce(f.member_capacity, 10 + coalesce(f.family_level, 1) * 5)) as member_capacity,
      count(fm.user_id)::int as member_count,
      coalesce(sum(coalesce(wr.net_worth, 0)), 0)::bigint as total_wealth,
      exists (
        select 1 from public.player_illegal_jobs pij
        where pij.user_id = f.leader_id and pij.status = 'active'
      ) as is_illegal
    from public.families f
    join public.family_memberships fm on fm.family_id = f.id
    left join public.profiles lp on lp.id = f.leader_id
    left join public.player_wealth_rankings wr on wr.user_id = fm.user_id
    where coalesce(f.is_active, true) = true
    group by f.id, lp.username
  ),
  ranked as (
    select
      fs.*,
      row_number() over (order by fs.total_wealth desc, fs.member_count desc, fs.name asc)::int as global_rank
    from fam_stats fs
  ),
  my_reqs as (
    select distinct on (fjr.family_id)
      fjr.id as req_id,
      fjr.family_id,
      fjr.status,
      fjr.reviewed_at
    from public.family_join_requests fjr
    where fjr.user_id = v_user
    order by fjr.family_id, fjr.created_at desc
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', r.id,
    'rank', r.global_rank,
    'name', r.name,
    'motto', coalesce(r.motto, ''),
    'logo_url', coalesce(r.logo_url, r.header_bg_url),
    'leader_id', r.leader_id,
    'leader_username', r.leader_username,
    'family_level', r.family_level,
    'member_count', r.member_count,
    'member_capacity', r.member_capacity,
    'total_wealth', r.total_wealth,
    'is_illegal', r.is_illegal,
    'is_member', (v_my_family = r.id),
    'in_another_family', (v_my_family is not null and v_my_family <> r.id),
    'my_request_id', case when mr.status = 'pending' then mr.req_id else null end,
    'my_request_status', mr.status,
    'cooldown_until', case
      when mr.status = 'rejected' and mr.reviewed_at is not null and mr.reviewed_at > now() - interval '24 hours'
        then mr.reviewed_at + interval '24 hours'
      else null
    end
  ) order by r.global_rank asc), '[]'::jsonb)
  into v_result
  from ranked r
  left join my_reqs mr on mr.family_id = r.id
  where (v_q = '' or lower(r.name) like '%' || v_q || '%')
    and (not coalesce(p_illegal_only, false) or r.is_illegal = true);

  return v_result;
end;
$function$;
revoke all on function public.list_families_directory_v1(text, boolean) from public, anon;
grant execute on function public.list_families_directory_v1(text, boolean) to authenticated;

-- ============================================================================
-- 7. RPC: Send Join Request (with 24h cooldown, single-family & capacity checks)
--    Also posts a live notice inside Family Chat!
-- ============================================================================
create or replace function public.request_join_family_v1(p_family_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_fam record;
  v_mem_cnt integer := 0;
  v_cap integer := 15;
  v_last_reject timestamptz;
  v_req public.family_join_requests%rowtype;
  v_username text;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_family_id is null then raise exception 'INVALID_FAMILY'; end if;

  if exists (select 1 from public.family_memberships where user_id = v_user) then
    raise exception 'ALREADY_IN_FAMILY';
  end if;

  select id, name, coalesce(is_active, true) as is_active,
         greatest(5, coalesce(member_capacity, 10 + coalesce(family_level, 1) * 5)) as cap
    into v_fam
  from public.families
  where id = p_family_id
  for update;

  if not found or not v_fam.is_active then raise exception 'FAMILY_NOT_FOUND'; end if;

  select count(*)::int into v_mem_cnt from public.family_memberships where family_id = p_family_id;
  v_cap := v_fam.cap;
  if v_mem_cnt >= v_cap then raise exception 'FAMILY_FULL'; end if;

  if exists (
    select 1 from public.family_join_requests
    where user_id = v_user and family_id = p_family_id and status = 'pending'
  ) then
    raise exception 'REQUEST_ALREADY_PENDING';
  end if;

  -- Enforce strict 24-hour cooldown after rejection
  select reviewed_at into v_last_reject
  from public.family_join_requests
  where user_id = v_user and family_id = p_family_id and status = 'rejected'
    and reviewed_at > now() - interval '24 hours'
  order by reviewed_at desc
  limit 1;

  if v_last_reject is not null then
    raise exception 'REQUEST_COOLDOWN_24H';
  end if;

  insert into public.family_join_requests (family_id, user_id, status)
  values (p_family_id, v_user, 'pending')
  returning * into v_req;

  if to_regclass('public.player_chat_messages') is not null then
    select coalesce(username, 'PLAYER') into v_username from public.profiles where id = v_user;
    insert into public.player_chat_messages (sender_id, channel, family_id, body)
    values (
      v_user, 'family', p_family_id,
      format('📥 درخواست عضویت جدید از طرف %s در فمیلی ثبت شد.', coalesce(v_username, 'PLAYER'))
    );
  end if;

  if to_regclass('public.game_logs') is not null then
    select coalesce(username, 'PLAYER') into v_username from public.profiles where id = v_user;
    insert into public.game_logs (actor_user_id, actor_name, event_type, summary, metadata)
    values (
      v_user, coalesce(v_username, 'PLAYER'), 'family_join_request',
      format('درخواست عضویت %s در فمیلی %s ثبت شد.', coalesce(v_username, 'PLAYER'), v_fam.name),
      jsonb_build_object('request_id', v_req.id, 'family_id', p_family_id)
    );
  end if;

  return jsonb_build_object('success', true, 'request_id', v_req.id, 'status', 'pending', 'family_id', p_family_id);
end;
$function$;
revoke all on function public.request_join_family_v1(uuid) from public, anon;
grant execute on function public.request_join_family_v1(uuid) to authenticated;

-- ============================================================================
-- 8. RPC: Cancel own pending join request
-- ============================================================================
create or replace function public.cancel_family_join_request_v1(p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_req public.family_join_requests%rowtype;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_req from public.family_join_requests where id = p_request_id for update;
  if not found or v_req.user_id <> v_user then raise exception 'REQUEST_NOT_FOUND'; end if;
  if v_req.status <> 'pending' then raise exception 'REQUEST_NOT_PENDING'; end if;

  update public.family_join_requests
  set status = 'cancelled', updated_at = now()
  where id = p_request_id;

  return jsonb_build_object('success', true, 'request_id', p_request_id, 'status', 'cancelled');
end;
$function$;
revoke all on function public.cancel_family_join_request_v1(uuid) from public, anon;
grant execute on function public.cancel_family_join_request_v1(uuid) to authenticated;

-- ============================================================================
-- 9. RPC: Get pending join requests for Family Chat (leader/counselor/official ONLY)
-- ============================================================================
create or replace function public.get_family_pending_join_requests_v1(p_family_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_role text;
  v_out jsonb := '[]'::jsonb;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_family_id is null then return '[]'::jsonb; end if;

  select public.normalize_family_role(role) into v_role
  from public.family_memberships
  where user_id = v_user and family_id = p_family_id
  limit 1;

  if v_role is null or v_role not in ('leader', 'counselor', 'official') then
    return '[]'::jsonb;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', r.id,
    'family_id', r.family_id,
    'family_name', f.name,
    'user_id', r.user_id,
    'username', coalesce(p.username, 'PLAYER'),
    'avatar_url', p.avatar_url,
    'status', r.status,
    'created_at', r.created_at
  ) order by r.created_at desc), '[]'::jsonb)
  into v_out
  from public.family_join_requests r
  join public.families f on f.id = r.family_id
  left join public.profiles p on p.id = r.user_id
  where r.family_id = p_family_id and r.status = 'pending';

  return v_out;
end;
$function$;
revoke all on function public.get_family_pending_join_requests_v1(uuid) from public, anon;
grant execute on function public.get_family_pending_join_requests_v1(uuid) to authenticated;

-- ============================================================================
-- 10. RPC: Atomic Accept / Reject Join Request (leader, counselor, official ONLY)
-- ============================================================================
create or replace function public.review_family_join_request_v1(
  p_request_id uuid,
  p_accept boolean
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
  v_req public.family_join_requests%rowtype;
  v_actor_role text;
  v_fam record;
  v_mem_cnt integer := 0;
  v_req_name text;
begin
  if v_actor is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_request_id is null then raise exception 'REQUEST_NOT_FOUND'; end if;

  select * into v_req from public.family_join_requests where id = p_request_id for update;
  if not found then raise exception 'REQUEST_NOT_FOUND'; end if;
  if v_req.status <> 'pending' then raise exception 'REQUEST_ALREADY_REVIEWED'; end if;

  select public.normalize_family_role(role) into v_actor_role
  from public.family_memberships
  where user_id = v_actor and family_id = v_req.family_id
  limit 1;

  if v_actor_role is null or v_actor_role not in ('leader', 'counselor', 'official') then
    raise exception 'FORBIDDEN_REVIEW';
  end if;

  select id, name, greatest(5, coalesce(member_capacity, 10 + coalesce(family_level, 1) * 5)) as cap
    into v_fam
  from public.families
  where id = v_req.family_id
  for update;

  select coalesce(username, 'PLAYER') into v_req_name from public.profiles where id = v_req.user_id;

  if not coalesce(p_accept, false) then
    update public.family_join_requests
    set status = 'rejected', reviewed_by = v_actor, reviewed_at = now(), updated_at = now()
    where id = p_request_id;

    return jsonb_build_object('success', true, 'request_id', p_request_id, 'status', 'rejected');
  end if;

  -- Accept path: enforce single family & capacity atomically
  if exists (select 1 from public.family_memberships where user_id = v_req.user_id) then
    update public.family_join_requests
    set status = 'cancelled', reviewed_by = v_actor, reviewed_at = now(), updated_at = now()
    where id = p_request_id;
    raise exception 'PLAYER_IN_ANOTHER_FAMILY';
  end if;

  select count(*)::int into v_mem_cnt from public.family_memberships where family_id = v_req.family_id;
  if v_mem_cnt >= v_fam.cap then
    raise exception 'FAMILY_FULL';
  end if;

  insert into public.family_memberships (family_id, user_id, role)
  values (v_req.family_id, v_req.user_id, 'unofficial');

  update public.profiles set family_name = v_fam.name where id = v_req.user_id;

  update public.family_join_requests
  set status = 'accepted', reviewed_by = v_actor, reviewed_at = now(), updated_at = now()
  where id = p_request_id;

  -- Auto-cancel any other pending requests from the same user
  update public.family_join_requests
  set status = 'cancelled', updated_at = now()
  where user_id = v_req.user_id and id <> p_request_id and status = 'pending';

  if to_regclass('public.player_chat_messages') is not null then
    insert into public.player_chat_messages (sender_id, channel, family_id, body)
    values (v_actor, 'family', v_req.family_id, format('✅ %s به فمیلی %s پیوست!', v_req_name, v_fam.name));
  end if;

  return jsonb_build_object('success', true, 'request_id', p_request_id, 'status', 'accepted', 'family_id', v_req.family_id);
end;
$function$;
revoke all on function public.review_family_join_request_v1(uuid, boolean) from public, anon;
grant execute on function public.review_family_join_request_v1(uuid, boolean) to authenticated;

-- ============================================================================
-- 11. RPC: Wealth Leaderboard (preserves global rank during username search!)
--     NEVER returns cash, bank balance, or safe contents.
-- ============================================================================
create or replace function public.list_wealth_leaderboard_v1(
  p_search text default '',
  p_limit integer default 50
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_q text := lower(trim(coalesce(p_search, '')));
  v_lim integer := greatest(1, least(200, coalesce(p_limit, 50)));
  v_out jsonb := '[]'::jsonb;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;

  with ranked as (
    select
      row_number() over (order by wr.net_worth desc, wr.username asc)::int as global_rank,
      wr.user_id,
      wr.username,
      wr.avatar_url,
      wr.net_worth,
      wr.properties_count,
      wr.vehicles_count,
      wr.businesses_count,
      wr.updated_at
    from public.player_wealth_rankings wr
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'rank', r.global_rank,
    'user_id', r.user_id,
    'username', r.username,
    'avatar_url', r.avatar_url,
    'net_worth', r.net_worth,
    'properties_count', r.properties_count,
    'vehicles_count', r.vehicles_count,
    'businesses_count', r.businesses_count,
    'updated_at', r.updated_at
  ) order by r.global_rank asc), '[]'::jsonb)
  into v_out
  from (
    select * from ranked
    where v_q = '' or lower(username) like '%' || v_q || '%'
    order by global_rank asc
    limit v_lim
  ) r;

  return v_out;
end;
$function$;
revoke all on function public.list_wealth_leaderboard_v1(text, integer) from public, anon;
grant execute on function public.list_wealth_leaderboard_v1(text, integer) to authenticated;

-- ============================================================================
-- 12. RPC: Public Wealth Profile (ZERO private financial details exposed)
-- ============================================================================
create or replace function public.get_public_wealth_profile_v1(p_target_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_viewer uuid := auth.uid();
  v_out jsonb;
begin
  if v_viewer is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_target_user_id is null then return null; end if;

  with ranked as (
    select
      row_number() over (order by wr.net_worth desc, wr.username asc)::int as global_rank,
      wr.user_id, wr.username, wr.avatar_url, wr.net_worth,
      wr.properties_count, wr.vehicles_count, wr.businesses_count
    from public.player_wealth_rankings wr
  )
  select jsonb_build_object(
    'rank', r.global_rank,
    'user_id', r.user_id,
    'username', r.username,
    'avatar_url', r.avatar_url,
    'net_worth', r.net_worth,
    'properties_count', r.properties_count,
    'vehicles_count', r.vehicles_count,
    'businesses_count', r.businesses_count
  )
  into v_out
  from ranked r
  where r.user_id = p_target_user_id;

  return v_out;
end;
$function$;
revoke all on function public.get_public_wealth_profile_v1(uuid) from public, anon;
grant execute on function public.get_public_wealth_profile_v1(uuid) to authenticated;

create or replace function public.refresh_my_wealth_rank_v1()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  perform public._recompute_player_wealth_v1(v_user);
  return jsonb_build_object('success', true);
end;
$function$;
revoke all on function public.refresh_my_wealth_rank_v1() from public, anon;
grant execute on function public.refresh_my_wealth_rank_v1() to authenticated;
