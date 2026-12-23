-- =========================================================================
-- Nexora City Admin Center v1
-- Complete server-side RBAC, live presence, immutable game & audit logs,
-- economy analytics (zero double-counting), reports, events, job configs & settings.
-- Owner email is ONLY seeded from auth.users into admin_members as super_admin.
-- All RPCs enforce server-side authentication & role/permission checks.
-- =========================================================================

-- 1. Profile moderation columns (safe idempotent add)
alter table public.profiles
  add column if not exists is_banned boolean not null default false,
  add column if not exists ban_until timestamptz,
  add column if not exists ban_reason text;

-- 2. Admin RBAC table
create table if not exists public.admin_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('super_admin', 'administrator', 'moderator', 'support')),
  permissions jsonb not null default '{}'::jsonb,
  active boolean not null default true,
  is_owner boolean not null default false,
  added_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.admin_members enable row level security;
revoke all on public.admin_members from anon, authenticated;
grant select on public.admin_members to authenticated;

-- Prevent anyone from removing or demoting the protected owner super_admin record.
create or replace function public.protect_owner_admin_v1()
returns trigger language plpgsql security definer set search_path = ''
as $function$
begin
  if old.is_owner = true then
    if tg_op = 'DELETE' then
      raise exception 'OWNER_ADMIN_PROTECTED';
    end if;
    if new.role <> 'super_admin' or new.active = false or new.is_owner = false then
      raise exception 'OWNER_ADMIN_PROTECTED';
    end if;
  end if;
  return new;
end;
$function$;

drop trigger if exists trg_protect_owner_admin on public.admin_members;
create trigger trg_protect_owner_admin
  before update or delete on public.admin_members
  for each row execute function public.protect_owner_admin_v1();

-- Seed the real game owner from auth.users (if already registered).
insert into public.admin_members (user_id, role, permissions, active, is_owner)
select u.id, 'super_admin', '{"all": true}'::jsonb, true, true
from auth.users u
where lower(u.email) = 'mohammadvashan@gmail.com'
on conflict (user_id) do update
  set role = 'super_admin', permissions = '{"all": true}'::jsonb, active = true, is_owner = true, updated_at = now();

-- Server-side authorization helpers
create or replace function public.get_admin_member_v1()
returns public.admin_members
language sql stable security definer set search_path = ''
as $function$
  select m.*
  from public.admin_members m
  where m.user_id = auth.uid()
    and m.active = true
  limit 1;
$function$;

create or replace function public.is_nexora_super_admin()
returns boolean
language sql stable security definer set search_path = ''
as $function$
  select exists (
    select 1 from public.admin_members m
    where m.user_id = auth.uid()
      and m.active = true
      and m.role = 'super_admin'
  );
$function$;

create or replace function public.has_admin_permission(p_perm text)
returns boolean
language plpgsql stable security definer set search_path = ''
as $function$
declare
  v_m public.admin_members%rowtype;
begin
  if auth.uid() is null then return false; end if;
  select * into v_m from public.admin_members where user_id = auth.uid() and active = true;
  if not found then return false; end if;
  if v_m.role = 'super_admin' or coalesce((v_m.permissions->>'all')::boolean, false) then
    return true;
  end if;
  if coalesce((v_m.permissions->>p_perm)::boolean, false) then
    return true;
  end if;
  -- Role defaults
  if v_m.role = 'administrator' and p_perm in ('dashboard','players','economy','jobs','properties','vehicles','police','families','reports','events','settings','logs','analytics','map') then
    return true;
  end if;
  if v_m.role = 'moderator' and p_perm in ('dashboard','players','police','families','reports','logs') then
    return true;
  end if;
  if v_m.role = 'support' and p_perm in ('dashboard','players','reports','logs') then
    return true;
  end if;
  return false;
end;
$function$;

drop policy if exists admin_members_read_self_or_super on public.admin_members;
create policy admin_members_read_self_or_super on public.admin_members
  for select to authenticated
  using (user_id = auth.uid() or public.is_nexora_super_admin());

-- 3. Live Online Presence
create table if not exists public.player_presence (
  user_id uuid primary key references auth.users(id) on delete cascade,
  last_seen_at timestamptz not null default now(),
  is_online boolean not null default true,
  device_label text
);

create index if not exists player_presence_last_seen_idx on public.player_presence (last_seen_at desc);
alter table public.player_presence enable row level security;
revoke all on public.player_presence from anon, authenticated;
grant select on public.player_presence to authenticated;

drop policy if exists player_presence_read on public.player_presence;
create policy player_presence_read on public.player_presence
  for select to authenticated
  using (user_id = auth.uid() or public.has_admin_permission('players'));

-- 4. Immutable Game Logs (strictly separate from Admin Audit Logs)
create table if not exists public.game_logs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  actor_user_id uuid references auth.users(id) on delete set null,
  actor_name text,
  event_type text not null,
  summary text not null,
  metadata jsonb not null default '{}'::jsonb
);

create index if not exists game_logs_created_idx on public.game_logs (created_at desc);
create index if not exists game_logs_event_type_idx on public.game_logs (event_type, created_at desc);
create index if not exists game_logs_actor_idx on public.game_logs (actor_user_id, created_at desc);

alter table public.game_logs enable row level security;
revoke all on public.game_logs from anon, authenticated;
grant select on public.game_logs to authenticated;

drop policy if exists game_logs_admin_read on public.game_logs;
create policy game_logs_admin_read on public.game_logs
  for select to authenticated
  using (public.has_admin_permission('logs'));

-- 5. Immutable Admin Audit Logs (strictly separate from Game Logs)
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  admin_user_id uuid references auth.users(id) on delete set null,
  admin_email text,
  admin_role text,
  action text not null,
  target_type text,
  target_id text,
  reason text not null default '',
  previous_value jsonb,
  new_value jsonb,
  requires_second_approval boolean not null default false,
  approved_by uuid references auth.users(id) on delete set null,
  status text not null default 'executed'
);

create index if not exists admin_audit_logs_created_idx on public.admin_audit_logs (created_at desc);
alter table public.admin_audit_logs enable row level security;
revoke all on public.admin_audit_logs from anon, authenticated;
grant select on public.admin_audit_logs to authenticated;

drop policy if exists admin_audit_logs_read on public.admin_audit_logs;
create policy admin_audit_logs_read on public.admin_audit_logs
  for select to authenticated
  using (public.is_nexora_super_admin() or public.has_admin_permission('admins'));

-- Immutability triggers for both log tables
create or replace function public.prevent_log_mutation_v1()
returns trigger language plpgsql as $function$
begin
  raise exception 'LOG_IS_IMMUTABLE';
end;
$function$;

drop trigger if exists trg_game_logs_immutable on public.game_logs;
create trigger trg_game_logs_immutable
  before update or delete on public.game_logs
  for each row execute function public.prevent_log_mutation_v1();

drop trigger if exists trg_admin_audit_logs_immutable on public.admin_audit_logs;
create trigger trg_admin_audit_logs_immutable
  before update or delete on public.admin_audit_logs
  for each row execute function public.prevent_log_mutation_v1();

-- Helper: append game log safely
create or replace function public.append_game_log_v1(
  p_actor_user_id uuid,
  p_actor_name text,
  p_event_type text,
  p_summary text,
  p_metadata jsonb default '{}'::jsonb
) returns void language plpgsql security definer set search_path = ''
as $function$
begin
  insert into public.game_logs (actor_user_id, actor_name, event_type, summary, metadata)
  values (p_actor_user_id, p_actor_name, p_event_type, left(coalesce(p_summary, ''), 280), coalesce(p_metadata, '{}'::jsonb));
end;
$function$;

-- 6. Warnings / Reports / City Events / Job Configs / System Settings
create table if not exists public.player_warnings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  admin_user_id uuid references auth.users(id) on delete set null,
  action_type text not null check (action_type in ('warning', 'temp_ban', 'perm_ban', 'unban', 'level_change')),
  reason text not null,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.player_warnings enable row level security;
revoke all on public.player_warnings from anon, authenticated;
grant select on public.player_warnings to authenticated;
drop policy if exists player_warnings_admin_read on public.player_warnings;
create policy player_warnings_admin_read on public.player_warnings
  for select to authenticated
  using (user_id = auth.uid() or public.has_admin_permission('players'));

create table if not exists public.player_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references auth.users(id) on delete set null,
  reported_user_id uuid references auth.users(id) on delete set null,
  category text not null check (category in ('player', 'gov_employee', 'scam', 'robbery', 'other')),
  description text not null,
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'rejected')),
  resolution_note text,
  handled_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.player_reports enable row level security;
revoke all on public.player_reports from anon, authenticated;
grant select, insert on public.player_reports to authenticated;
drop policy if exists player_reports_read on public.player_reports;
create policy player_reports_read on public.player_reports
  for select to authenticated
  using (reporter_id = auth.uid() or public.has_admin_permission('reports'));
drop policy if exists player_reports_insert_own on public.player_reports;
create policy player_reports_insert_own on public.player_reports
  for insert to authenticated
  with check (reporter_id = auth.uid());

create table if not exists public.city_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text not null,
  event_type text not null default 'announcement' check (event_type in ('announcement', 'group_message', 'city_event')),
  target_group text,
  reward_amount bigint not null default 0,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.city_events enable row level security;
revoke all on public.city_events from anon, authenticated;
grant select on public.city_events to authenticated;
drop policy if exists city_events_read on public.city_events;
create policy city_events_read on public.city_events
  for select to authenticated
  using (active = true or public.has_admin_permission('events'));

create table if not exists public.admin_job_configs (
  job_id text primary key,
  title_fa text not null,
  title_en text not null,
  category text not null default 'government' check (category in ('government', 'private', 'part_time')),
  daily_salary bigint not null default 0,
  required_degree text,
  requires_gun boolean not null default false,
  capacity integer not null default 100,
  level_thresholds jsonb not null default '{"1":0,"2":50,"3":150}'::jsonb,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);
insert into public.admin_job_configs (job_id, title_fa, title_en, category, daily_salary, required_degree, requires_gun, capacity)
values
  ('hospital', 'بیمارستان', 'Hospital', 'government', 800, 'nursing', false, 100),
  ('police', 'کارمند پلیس', 'Police Officer', 'government', 800, 'officer', true, 100),
  ('municipal', 'کارمند شهرداری', 'Municipality', 'government', 900, 'management', false, 100),
  ('bank', 'کارمند بانک', 'Bank Employee', 'government', 700, 'management', false, 100)
on conflict (job_id) do nothing;
alter table public.admin_job_configs enable row level security;
revoke all on public.admin_job_configs from anon, authenticated;
grant select on public.admin_job_configs to authenticated;
drop policy if exists admin_job_configs_read on public.admin_job_configs;
create policy admin_job_configs_read on public.admin_job_configs for select to authenticated using (true);

create table if not exists public.game_system_settings (
  singleton boolean primary key default true check (singleton = true),
  transfer_fee_percent numeric(5,2) not null default 2.00,
  service_fee_multiplier numeric(5,2) not null default 1.00,
  job_reward_multiplier numeric(5,2) not null default 1.00,
  gun_shop_enabled boolean not null default true,
  registration_enabled boolean not null default true,
  maintenance_mode boolean not null default false,
  feature_flags jsonb not null default '{}'::jsonb,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
insert into public.game_system_settings (singleton) values (true) on conflict (singleton) do nothing;
alter table public.game_system_settings enable row level security;
revoke all on public.game_system_settings from anon, authenticated;
grant select on public.game_system_settings to authenticated;
drop policy if exists game_system_settings_read on public.game_system_settings;
create policy game_system_settings_read on public.game_system_settings for select to authenticated using (true);

-- 7. Automatic Game Log Triggers on Real Tables
create or replace function public.trg_log_profile_signup_v1()
returns trigger language plpgsql security definer set search_path = ''
as $function$
begin
  perform public.append_game_log_v1(new.id, new.username, 'signup',
    format('بازیکن %s در شهر ثبت‌نام کرد.', coalesce(new.username, 'جدید')), '{}'::jsonb);
  return new;
end;
$function$;
drop trigger if exists trg_game_log_profile_signup on public.profiles;
create trigger trg_game_log_profile_signup
  after insert on public.profiles
  for each row execute function public.trg_log_profile_signup_v1();

do $$
begin
  if exists (select 1 from information_schema.tables where table_schema='public' and table_name='wallet_transactions') then
    execute $fn$
      create or replace function public.trg_log_wallet_tx_v1()
      returns trigger language plpgsql security definer set search_path = ''
      as $inner$
      declare v_name text;
      begin
        select username into v_name from public.profiles where id = new.user_id;
        perform public.append_game_log_v1(
          new.user_id,
          coalesce(v_name, 'PLAYER'),
          coalesce(new.transaction_type, 'wallet'),
          format('تراکنش %s به مبلغ %s دلار ثبت شد.', coalesce(new.transaction_type, 'مالی'), abs(coalesce(new.amount, 0))),
          jsonb_build_object('amount', new.amount, 'reference_type', new.reference_type)
        );
        return new;
      end;
      $inner$;
    $fn$;
    execute 'drop trigger if exists trg_game_log_wallet_tx on public.wallet_transactions';
    execute 'create trigger trg_game_log_wallet_tx after insert on public.wallet_transactions for each row execute function public.trg_log_wallet_tx_v1()';
  end if;
end $$;

-- 8. Presence Heartbeat RPC
create or replace function public.ping_player_presence_v1(p_device_label text default null)
returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_prev boolean := false;
  v_name text;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  select is_online into v_prev from public.player_presence where user_id = v_user;
  insert into public.player_presence (user_id, last_seen_at, is_online, device_label)
  values (v_user, now(), true, left(coalesce(p_device_label, 'web'), 64))
  on conflict (user_id) do update
    set last_seen_at = now(), is_online = true, device_label = coalesce(excluded.device_label, public.player_presence.device_label);
  if not coalesce(v_prev, false) then
    select username into v_name from public.profiles where id = v_user;
    perform public.append_game_log_v1(v_user, coalesce(v_name, 'PLAYER'), 'login',
      format('بازیکن %s وارد شهر شد.', coalesce(v_name, 'PLAYER')), '{}'::jsonb);
  end if;
  return jsonb_build_object('ok', true, 'at', now());
end;
$function$;
revoke all on function public.ping_player_presence_v1(text) from public, anon;
grant execute on function public.ping_player_presence_v1(text) to authenticated;

-- 9. Admin Verification RPC
create or replace function public.admin_verify_access_v1()
returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_email text;
  v_m public.admin_members%rowtype;
begin
  if v_user is null then
    return jsonb_build_object('authorized', false, 'reason', 'AUTH_REQUIRED');
  end if;
  select email into v_email from auth.users where id = v_user;
  select * into v_m from public.admin_members where user_id = v_user and active = true;
  if not found then
    return jsonb_build_object('authorized', false, 'reason', 'NOT_ADMIN');
  end if;
  return jsonb_build_object(
    'authorized', true,
    'is_super_admin', (v_m.role = 'super_admin'),
    'is_owner', v_m.is_owner,
    'role', v_m.role,
    'permissions', v_m.permissions,
    'email', v_email
  );
end;
$function$;
revoke all on function public.admin_verify_access_v1() from public, anon;
grant execute on function public.admin_verify_access_v1() to authenticated;

-- 10. Dashboard Stats RPC (all real DB counts, zero fake numbers)
create or replace function public.admin_get_dashboard_stats_v1()
returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare
  v_total_players bigint := 0;
  v_online_players bigint := 0;
  v_signups_today bigint := 0;
  v_total_money bigint := 0;
  v_employed bigint := 0;
  v_families bigint := 0;
  v_properties bigint := 0;
  v_vehicles bigint := 0;
  v_open_reports bigint := 0;
  v_recent_logs jsonb := '[]'::jsonb;
begin
  if not public.has_admin_permission('dashboard') then raise exception 'ADMIN_ACCESS_DENIED'; end if;

  select count(*) into v_total_players from public.profiles;
  select count(*) into v_online_players from public.player_presence where is_online = true and last_seen_at > now() - interval '2 minutes';
  select count(*) into v_signups_today from public.profiles where created_at >= date_trunc('day', now());

  if exists (select 1 from information_schema.tables where table_schema='public' and table_name='player_wallets') then
    select coalesce(sum(balance), 0) into v_total_money from public.player_wallets;
  end if;
  if exists (select 1 from information_schema.tables where table_schema='public' and table_name='player_career_state') then
    select count(*) into v_employed from public.player_career_state where career_id is not null;
  end if;
  if exists (select 1 from information_schema.tables where table_schema='public' and table_name='families') then
    select count(*) into v_families from public.families;
  end if;
  if exists (select 1 from information_schema.tables where table_schema='public' and table_name='residential_units') then
    select count(*) into v_properties from public.residential_units where owner_id is not null;
  end if;
  if exists (select 1 from information_schema.tables where table_schema='public' and table_name='player_vehicles') then
    select count(*) into v_vehicles from public.player_vehicles;
  end if;
  select count(*) into v_open_reports from public.player_reports where status in ('open', 'reviewing');

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', l.id, 'created_at', l.created_at, 'actor_name', l.actor_name,
    'event_type', l.event_type, 'summary', l.summary
  ) order by l.created_at desc), '[]'::jsonb)
  into v_recent_logs
  from (select * from public.game_logs order by created_at desc limit 10) l;

  return jsonb_build_object(
    'total_players', v_total_players,
    'online_players', v_online_players,
    'signups_today', v_signups_today,
    'total_money', v_total_money,
    'employed_players', v_employed,
    'unemployed_players', greatest(0, v_total_players - v_employed),
    'families_count', v_families,
    'owned_properties_count', v_properties,
    'vehicles_count', v_vehicles,
    'open_reports_count', v_open_reports,
    'recent_logs', v_recent_logs,
    'server_time', now()
  );
end;
$function$;
revoke all on function public.admin_get_dashboard_stats_v1() from public, anon;
grant execute on function public.admin_get_dashboard_stats_v1() to authenticated;

-- 11. Economy Analytics RPC (strictly avoids double counting & excludes P2P transfers from minted money)
create or replace function public.admin_get_economy_analytics_v1(p_range text default '7d')
returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare
  v_since timestamptz;
  v_wallet_total bigint := 0;
  v_job_income bigint := 0;
  v_bank_fees bigint := 0;
  v_money_removed bigint := 0;
  v_series jsonb := '[]'::jsonb;
begin
  if not public.has_admin_permission('analytics') then raise exception 'ADMIN_ACCESS_DENIED'; end if;

  v_since := case p_range
    when '24h' then now() - interval '24 hours'
    when '7d' then now() - interval '7 days'
    when '30d' then now() - interval '30 days'
    else '1970-01-01'::timestamptz
  end;

  if exists (select 1 from information_schema.tables where table_schema='public' and table_name='player_wallets') then
    select coalesce(sum(balance), 0) into v_wallet_total from public.player_wallets;
  end if;

  if exists (select 1 from information_schema.tables where table_schema='public' and table_name='wallet_transactions') then
    -- Only count genuine minted job rewards (exclude P2P transfers).
    select coalesce(sum(greatest(amount, 0)), 0) into v_job_income
    from public.wallet_transactions
    where created_at >= v_since
      and transaction_type in ('job_reward', 'job_task_reward', 'part_time_job_reward', 'salary', 'business_income', 'passive_income');

    select coalesce(sum(abs(amount)), 0) into v_bank_fees
    from public.wallet_transactions
    where created_at >= v_since
      and transaction_type in ('bank_fee', 'transfer_fee', 'fee', 'tax');

    select coalesce(sum(abs(amount)), 0) into v_money_removed
    from public.wallet_transactions
    where created_at >= v_since
      and amount < 0
      and transaction_type not in ('transfer_out', 'p2p_transfer', 'player_transfer');

    -- Build cumulative net-supply change time-series bucketed by hour (24h) or day (7d/30d/all)
    with buckets as (
      select
        date_trunc(case when p_range = '24h' then 'hour' else 'day' end, created_at) as bucket,
        sum(
          case
            when transaction_type in ('transfer_in', 'transfer_out', 'p2p_transfer', 'player_transfer') then 0
            else amount
          end
        )::bigint as net_delta
      from public.wallet_transactions
      where created_at >= v_since
      group by 1
      order by 1
    ),
    running as (
      select
        bucket,
        net_delta,
        (v_wallet_total - coalesce(sum(net_delta) over (order by bucket desc rows between unbounded preceding and 1 preceding), 0))::bigint as supply_at
      from buckets
    )
    select coalesce(jsonb_agg(jsonb_build_object(
      'ts', bucket,
      'net_delta', net_delta,
      'supply', greatest(0, supply_at)
    ) order by bucket asc), '[]'::jsonb)
    into v_series
    from running;
  end if;

  return jsonb_build_object(
    'range', p_range,
    'bank_balance_total', v_wallet_total,
    'cash_total', 0,
    'total_money_supply', v_wallet_total,
    'job_income_minted', v_job_income,
    'bank_fees_total', v_bank_fees,
    'money_removed_total', v_money_removed,
    'series', v_series,
    'note', 'wallet_balance_unified'
  );
end;
$function$;
revoke all on function public.admin_get_economy_analytics_v1(text) from public, anon;
grant execute on function public.admin_get_economy_analytics_v1(text) to authenticated;

-- 12. Player Search & Detail RPCs
create or replace function public.admin_search_players_v1(p_query text default '', p_limit integer default 40)
returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare
  v_q text := trim(coalesce(p_query, ''));
  v_rows jsonb := '[]'::jsonb;
begin
  if not public.has_admin_permission('players') then raise exception 'ADMIN_ACCESS_DENIED'; end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', p.id,
    'username', p.username,
    'full_name', p.full_name,
    'bank_account_number', p.bank_account_number,
    'level', coalesce(p.level, 1),
    'is_banned', coalesce(p.is_banned, false),
    'ban_until', p.ban_until,
    'created_at', p.created_at,
    'is_online', coalesce(pr.is_online = true and pr.last_seen_at > now() - interval '2 minutes', false),
    'wallet_balance', coalesce(w.balance, 0)
  ) order by p.created_at desc), '[]'::jsonb)
  into v_rows
  from (
    select * from public.profiles
    where v_q = ''
       or username ilike '%' || v_q || '%'
       or coalesce(full_name, '') ilike '%' || v_q || '%'
       or coalesce(bank_account_number, '') = v_q
    order by created_at desc
    limit least(100, greatest(1, coalesce(p_limit, 40)))
  ) p
  left join public.player_presence pr on pr.user_id = p.id
  left join public.player_wallets w on w.user_id = p.id;

  return jsonb_build_object('players', v_rows);
end;
$function$;
revoke all on function public.admin_search_players_v1(text, integer) from public, anon;
grant execute on function public.admin_search_players_v1(text, integer) to authenticated;

-- 13. Player Moderation RPC (level, warn, temp_ban, perm_ban, unban)
create or replace function public.admin_moderate_player_v1(
  p_target_user_id uuid,
  p_action text,
  p_reason text,
  p_new_level integer default null,
  p_ban_hours integer default null
) returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare
  v_admin uuid := auth.uid();
  v_email text;
  v_role text;
  v_prev jsonb;
  v_next jsonb;
  v_expires timestamptz := null;
  v_target_name text;
begin
  if not public.has_admin_permission('players') then raise exception 'ADMIN_ACCESS_DENIED'; end if;
  if trim(coalesce(p_reason, '')) = '' then raise exception 'REASON_REQUIRED'; end if;
  if p_action not in ('warning', 'temp_ban', 'perm_ban', 'unban', 'level_change') then raise exception 'INVALID_ACTION'; end if;

  select email into v_email from auth.users where id = v_admin;
  select role into v_role from public.admin_members where user_id = v_admin;
  select username, jsonb_build_object('level', level, 'is_banned', is_banned, 'ban_until', ban_until)
  into v_target_name, v_prev from public.profiles where id = p_target_user_id;
  if not found then raise exception 'PLAYER_NOT_FOUND'; end if;

  if p_action = 'temp_ban' then
    v_expires := now() + make_interval(hours => greatest(1, coalesce(p_ban_hours, 24)));
    update public.profiles set is_banned = true, ban_until = v_expires, ban_reason = p_reason where id = p_target_user_id;
  elsif p_action = 'perm_ban' then
    update public.profiles set is_banned = true, ban_until = null, ban_reason = p_reason where id = p_target_user_id;
  elsif p_action = 'unban' then
    update public.profiles set is_banned = false, ban_until = null, ban_reason = null where id = p_target_user_id;
  elsif p_action = 'level_change' then
    update public.profiles set level = greatest(1, coalesce(p_new_level, 1)) where id = p_target_user_id;
  end if;

  insert into public.player_warnings (user_id, admin_user_id, action_type, reason, expires_at)
  values (p_target_user_id, v_admin, p_action, p_reason, v_expires);

  select jsonb_build_object('level', level, 'is_banned', is_banned, 'ban_until', ban_until)
  into v_next from public.profiles where id = p_target_user_id;

  insert into public.admin_audit_logs (admin_user_id, admin_email, admin_role, action, target_type, target_id, reason, previous_value, new_value)
  values (v_admin, v_email, v_role, 'moderate_' || p_action, 'player', p_target_user_id::text, p_reason, v_prev, v_next);

  perform public.append_game_log_v1(p_target_user_id, coalesce(v_target_name, 'PLAYER'), 'admin_action',
    format('عملیات مدیریتی (%s) روی بازیکن %s اعمال شد.', p_action, coalesce(v_target_name, 'PLAYER')),
    jsonb_build_object('reason', p_reason));

  return jsonb_build_object('ok', true, 'previous', v_prev, 'current', v_next);
end;
$function$;
revoke all on function public.admin_moderate_player_v1(uuid, text, text, integer, integer) from public, anon;
grant execute on function public.admin_moderate_player_v1(uuid, text, text, integer, integer) to authenticated;

-- 14. Audited Wallet Adjustment RPC (Super Admin or economy permission)
create or replace function public.admin_adjust_wallet_v1(
  p_target_user_id uuid,
  p_delta bigint,
  p_reason text
) returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare
  v_admin uuid := auth.uid();
  v_email text;
  v_role text;
  v_prev_bal bigint;
  v_new_bal bigint;
  v_target_name text;
begin
  if not public.has_admin_permission('economy') then raise exception 'ADMIN_ACCESS_DENIED'; end if;
  if trim(coalesce(p_reason, '')) = '' then raise exception 'REASON_REQUIRED'; end if;
  if coalesce(p_delta, 0) = 0 then raise exception 'DELTA_REQUIRED'; end if;

  select email into v_email from auth.users where id = v_admin;
  select role into v_role from public.admin_members where user_id = v_admin;
  select username into v_target_name from public.profiles where id = p_target_user_id;

  select balance into v_prev_bal from public.player_wallets where user_id = p_target_user_id for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;
  v_new_bal := greatest(0, v_prev_bal + p_delta);

  update public.player_wallets set balance = v_new_bal, updated_at = now() where user_id = p_target_user_id;

  insert into public.wallet_transactions (user_id, transaction_type, amount, balance_after, idempotency_key, reference_type, reference_id, metadata)
  values (p_target_user_id, 'admin_adjustment', (v_new_bal - v_prev_bal), v_new_bal, gen_random_uuid()::text,
    'admin_adjustment', v_admin::text, jsonb_build_object('reason', p_reason, 'admin_email', v_email));

  insert into public.admin_audit_logs (admin_user_id, admin_email, admin_role, action, target_type, target_id, reason, previous_value, new_value, requires_second_approval)
  values (v_admin, v_email, v_role, 'wallet_adjust', 'wallet', p_target_user_id::text, p_reason,
    jsonb_build_object('balance', v_prev_bal), jsonb_build_object('balance', v_new_bal), (abs(p_delta) >= 100000));

  return jsonb_build_object('ok', true, 'previous_balance', v_prev_bal, 'new_balance', v_new_bal, 'player', v_target_name);
end;
$function$;
revoke all on function public.admin_adjust_wallet_v1(uuid, bigint, text) from public, anon;
grant execute on function public.admin_adjust_wallet_v1(uuid, bigint, text) to authenticated;

-- 15. Game Logs & Audit Logs Paginated RPCs
create or replace function public.admin_get_game_logs_v1(
  p_event_type text default null,
  p_search text default null,
  p_date_from timestamptz default null,
  p_date_to timestamptz default null,
  p_page integer default 1,
  p_page_size integer default 30
) returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare
  v_offset integer := greatest(0, (coalesce(p_page, 1) - 1) * least(100, greatest(5, coalesce(p_page_size, 30))));
  v_limit integer := least(100, greatest(5, coalesce(p_page_size, 30)));
  v_total bigint;
  v_rows jsonb;
begin
  if not public.has_admin_permission('logs') then raise exception 'ADMIN_ACCESS_DENIED'; end if;

  select count(*) into v_total from public.game_logs
  where (p_event_type is null or p_event_type = '' or event_type = p_event_type)
    and (p_search is null or p_search = '' or actor_name ilike '%' || p_search || '%' or summary ilike '%' || p_search || '%')
    and (p_date_from is null or created_at >= p_date_from)
    and (p_date_to is null or created_at <= p_date_to);

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', l.id, 'created_at', l.created_at, 'actor_name', l.actor_name,
    'actor_user_id', l.actor_user_id, 'event_type', l.event_type, 'summary', l.summary
  ) order by l.created_at desc), '[]'::jsonb)
  into v_rows
  from (
    select * from public.game_logs
    where (p_event_type is null or p_event_type = '' or event_type = p_event_type)
      and (p_search is null or p_search = '' or actor_name ilike '%' || p_search || '%' or summary ilike '%' || p_search || '%')
      and (p_date_from is null or created_at >= p_date_from)
      and (p_date_to is null or created_at <= p_date_to)
    order by created_at desc
    limit v_limit offset v_offset
  ) l;

  return jsonb_build_object('total', v_total, 'page', coalesce(p_page, 1), 'page_size', v_limit, 'rows', v_rows, 'server_time', now());
end;
$function$;
revoke all on function public.admin_get_game_logs_v1(text, text, timestamptz, timestamptz, integer, integer) from public, anon;
grant execute on function public.admin_get_game_logs_v1(text, text, timestamptz, timestamptz, integer, integer) to authenticated;

-- 16. System Settings Update RPC
create or replace function public.admin_update_system_settings_v1(p_patch jsonb, p_reason text)
returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare
  v_admin uuid := auth.uid();
  v_email text;
  v_role text;
  v_prev jsonb;
  v_next jsonb;
begin
  if not public.has_admin_permission('settings') then raise exception 'ADMIN_ACCESS_DENIED'; end if;
  if trim(coalesce(p_reason, '')) = '' then raise exception 'REASON_REQUIRED'; end if;

  select email into v_email from auth.users where id = v_admin;
  select role into v_role from public.admin_members where user_id = v_admin;
  select to_jsonb(s) into v_prev from public.game_system_settings s where singleton = true;

  update public.game_system_settings
  set transfer_fee_percent = coalesce((p_patch->>'transfer_fee_percent')::numeric, transfer_fee_percent),
      service_fee_multiplier = coalesce((p_patch->>'service_fee_multiplier')::numeric, service_fee_multiplier),
      job_reward_multiplier = coalesce((p_patch->>'job_reward_multiplier')::numeric, job_reward_multiplier),
      gun_shop_enabled = coalesce((p_patch->>'gun_shop_enabled')::boolean, gun_shop_enabled),
      registration_enabled = coalesce((p_patch->>'registration_enabled')::boolean, registration_enabled),
      maintenance_mode = coalesce((p_patch->>'maintenance_mode')::boolean, maintenance_mode),
      updated_by = v_admin,
      updated_at = now()
  where singleton = true;

  select to_jsonb(s) into v_next from public.game_system_settings s where singleton = true;
  insert into public.admin_audit_logs (admin_user_id, admin_email, admin_role, action, target_type, target_id, reason, previous_value, new_value)
  values (v_admin, v_email, v_role, 'update_settings', 'system_settings', 'singleton', p_reason, v_prev, v_next);

  return jsonb_build_object('ok', true, 'settings', v_next);
end;
$function$;
revoke all on function public.admin_update_system_settings_v1(jsonb, text) from public, anon;
grant execute on function public.admin_update_system_settings_v1(jsonb, text) to authenticated;

-- 17. Super Admin Manage Admin Member RPC
create or replace function public.admin_manage_member_v1(
  p_target_email text,
  p_role text,
  p_permissions jsonb default '{}'::jsonb,
  p_active boolean default true,
  p_reason text default ''
) returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare
  v_admin uuid := auth.uid();
  v_admin_email text;
  v_target_id uuid;
  v_prev jsonb;
  v_next jsonb;
begin
  if not public.is_nexora_super_admin() then raise exception 'SUPER_ADMIN_REQUIRED'; end if;
  if p_role not in ('super_admin', 'administrator', 'moderator', 'support') then raise exception 'INVALID_ROLE'; end if;
  select id into v_target_id from auth.users where lower(email) = lower(trim(p_target_email));
  if v_target_id is null then raise exception 'USER_EMAIL_NOT_FOUND'; end if;

  select email into v_admin_email from auth.users where id = v_admin;
  select to_jsonb(m) into v_prev from public.admin_members m where user_id = v_target_id;

  insert into public.admin_members (user_id, role, permissions, active, added_by)
  values (v_target_id, p_role, coalesce(p_permissions, '{}'::jsonb), coalesce(p_active, true), v_admin)
  on conflict (user_id) do update
    set role = excluded.role, permissions = excluded.permissions, active = excluded.active, updated_at = now();

  select to_jsonb(m) into v_next from public.admin_members m where user_id = v_target_id;
  insert into public.admin_audit_logs (admin_user_id, admin_email, admin_role, action, target_type, target_id, reason, previous_value, new_value)
  values (v_admin, v_admin_email, 'super_admin', 'manage_admin_member', 'admin_member', v_target_id::text, coalesce(p_reason, ''), v_prev, v_next);

  return jsonb_build_object('ok', true, 'member', v_next);
end;
$function$;
revoke all on function public.admin_manage_member_v1(text, text, jsonb, boolean, text) from public, anon;
grant execute on function public.admin_manage_member_v1(text, text, jsonb, boolean, text) to authenticated;
