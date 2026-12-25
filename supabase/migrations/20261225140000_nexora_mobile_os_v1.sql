-- ============================================================================
-- NEXORA MOBILE OS v1
-- Unified, server-enforced backend for all 5 Nexora Mobile apps:
--   1. Contacts & Private Messages (reuses player_friendships + player_blocks + direct_messages)
--   2. Notifications (player_notifications + live triggers on bank/family/job/market)
--   3. Mobile Bank (reuses player_wallets, profiles.bank_account_number, bank_transactions, bank_transfer_by_account_v1; LV.4+ gate)
--   4. Nexora Market (market_listings + market_offers; atomic real ownership transfer on player_vehicles & residential_units; LV.3+ gate)
--   5. Crypto Wallet & Market (crypto_assets, crypto_price_history, player_crypto_holdings, crypto_trades, internal pricing engine; LV.5+ gate)
-- STRICT SECURITY:
--   - All app level gates enforced server-side.
--   - All financial & ownership mutations atomic with deterministic row locks + idempotency.
--   - Zero parallel bank accounts or asset ownership tables.
-- ============================================================================

-- ============================================================================
-- 0. Shared helpers & wallet/bank extensions
-- ============================================================================
alter table public.player_wallets
  add column if not exists crypto_usd_balance numeric(18,2) not null default 0 check (crypto_usd_balance >= 0);

-- Widen bank_transactions.transaction_type safely to record market & crypto bank flows.
do $$
declare
  v_con text;
begin
  if to_regclass('public.bank_transactions') is not null then
    for v_con in
      select c.conname
      from pg_constraint c
      join pg_class t on t.oid = c.conrelid
      join pg_namespace n on n.oid = t.relnamespace
      where n.nspname = 'public' and t.relname = 'bank_transactions'
        and c.contype = 'c'
        and pg_get_constraintdef(c.oid) ilike '%transaction_type%'
    loop
      execute format('alter table public.bank_transactions drop constraint %I', v_con);
    end loop;
    alter table public.bank_transactions
      add constraint bank_transactions_transaction_type_check
      check (transaction_type in (
        'deposit','withdrawal','transfer_out','transfer_in',
        'investment_open','investment_payout',
        'market_buy','market_sell','crypto_deposit','crypto_withdraw','salary','fee','fine'
      ));
  end if;
end $$;

create or replace function public._nx_player_level_v1(p_user_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $function$
  select coalesce((select level from public.profiles where id = p_user_id), 1);
$function$;
revoke all on function public._nx_player_level_v1(uuid) from public, anon, authenticated;

-- ============================================================================
-- 1. Notifications System + Automatic Event Triggers
-- ============================================================================
create table if not exists public.player_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('bank','family','job','legal','market','system')),
  title text not null,
  body text not null,
  action_type text,
  action_ref_id text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists player_notifications_user_created_idx
  on public.player_notifications (user_id, created_at desc);

alter table public.player_notifications enable row level security;
revoke all on public.player_notifications from public, anon, authenticated;
grant select, update, delete on public.player_notifications to authenticated;

drop policy if exists player_notifications_select_own on public.player_notifications;
create policy player_notifications_select_own on public.player_notifications
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists player_notifications_update_own on public.player_notifications;
create policy player_notifications_update_own on public.player_notifications
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists player_notifications_delete_own on public.player_notifications;
create policy player_notifications_delete_own on public.player_notifications
  for delete to authenticated using (user_id = (select auth.uid()));

create or replace function public._push_notification_v1(
  p_user_id uuid,
  p_category text,
  p_title text,
  p_body text,
  p_action_type text default null,
  p_action_ref_id text default null
) returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if p_user_id is null then return; end if;
  insert into public.player_notifications(user_id, category, title, body, action_type, action_ref_id)
  values (
    p_user_id,
    case when p_category in ('bank','family','job','legal','market','system') then p_category else 'system' end,
    left(coalesce(p_title, 'اعلان سیستم'), 120),
    left(coalesce(p_body, ''), 500),
    p_action_type,
    p_action_ref_id
  );
end;
$function$;
revoke all on function public._push_notification_v1(uuid,text,text,text,text,text) from public, anon, authenticated;

-- Trigger: bank_transactions -> real bank notifications
create or replace function public._trg_notify_bank_tx_v1()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_title text;
  v_body text;
  v_amt text := to_char(abs(NEW.amount), 'FM999,999,999,999');
begin
  if NEW.transaction_type = 'transfer_in' then
    v_title := 'واریز بانکی';
    v_body := 'مبلغ $' || v_amt || ' به حساب بانکی شما واریز شد.';
  elsif NEW.transaction_type = 'transfer_out' then
    v_title := 'انتقال وجه';
    v_body := 'مبلغ $' || v_amt || ' از حساب بانکی شما کسر شد.';
  elsif NEW.transaction_type = 'deposit' then
    v_title := 'واریز به حساب';
    v_body := 'مبلغ $' || v_amt || ' به حساب بانکی واریز شد.';
  elsif NEW.transaction_type = 'withdrawal' then
    v_title := 'برداشت از حساب';
    v_body := 'مبلغ $' || v_amt || ' از حساب بانکی برداشت شد.';
  elsif NEW.transaction_type = 'salary' then
    v_title := 'واریز حقوق';
    v_body := 'مبلغ $' || v_amt || ' بابت حقوق به حساب شما واریز شد.';
  elsif NEW.transaction_type = 'investment_payout' then
    v_title := 'سود سرمایه‌گذاری';
    v_body := 'مبلغ $' || v_amt || ' بابت تسویه سرمایه‌گذاری واریز شد.';
  else
    return NEW;
  end if;
  perform public._push_notification_v1(NEW.user_id, 'bank', v_title, v_body, null, NEW.id::text);
  return NEW;
end;
$function$;
revoke all on function public._trg_notify_bank_tx_v1() from public, anon, authenticated;

do $$
begin
  if to_regclass('public.bank_transactions') is not null then
    drop trigger if exists trg_notify_bank_tx_v1 on public.bank_transactions;
    create trigger trg_notify_bank_tx_v1
      after insert on public.bank_transactions
      for each row execute function public._trg_notify_bank_tx_v1();
  end if;
end $$;

-- Trigger: family_invites -> real interactive family notification
create or replace function public._trg_notify_family_invite_v1()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_fam_name text;
begin
  if NEW.status <> 'pending' then return NEW; end if;
  select name into v_fam_name from public.families where id = NEW.family_id;
  perform public._push_notification_v1(
    NEW.invitee_id,
    'family',
    'دعوت به فمیلی',
    'شما به فمیلی «' || coalesce(v_fam_name, 'Nexora') || '» دعوت شده‌اید.',
    'family_invite',
    NEW.id::text
  );
  return NEW;
end;
$function$;
revoke all on function public._trg_notify_family_invite_v1() from public, anon, authenticated;

do $$
begin
  if to_regclass('public.family_invites') is not null then
    drop trigger if exists trg_notify_family_invite_v1 on public.family_invites;
    create trigger trg_notify_family_invite_v1
      after insert on public.family_invites
      for each row execute function public._trg_notify_family_invite_v1();
  end if;
end $$;

-- Trigger: family_memberships role update -> notification
create or replace function public._trg_notify_family_role_v1()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if NEW.role is distinct from OLD.role then
    perform public._push_notification_v1(
      NEW.user_id,
      'family',
      'تغییر سمت در فمیلی',
      'رتبه شما در فمیلی به «' || coalesce(NEW.role, 'member') || '» تغییر یافت.',
      null,
      NEW.family_id::text
    );
  end if;
  return NEW;
end;
$function$;
revoke all on function public._trg_notify_family_role_v1() from public, anon, authenticated;

do $$
begin
  if to_regclass('public.family_memberships') is not null then
    drop trigger if exists trg_notify_family_role_v1 on public.family_memberships;
    create trigger trg_notify_family_role_v1
      after update of role on public.family_memberships
      for each row execute function public._trg_notify_family_role_v1();
  end if;
end $$;

-- Trigger: player_job_history -> hiring/dismissal notification
create or replace function public._trg_notify_job_history_v1()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if TG_OP = 'INSERT' and NEW.is_current then
    perform public._push_notification_v1(
      NEW.user_id, 'job', 'استخدام جدید',
      'شما در شغل «' || coalesce(NEW.job_title, NEW.job_id) || '» مشغول به کار شدید.',
      null, NEW.id::text
    );
  elsif TG_OP = 'UPDATE' and OLD.is_current = true and NEW.is_current = false then
    perform public._push_notification_v1(
      NEW.user_id, 'job',
      case when NEW.end_reason = 'dismissed' then 'اخراج از شغل' else 'پایان همکاری شغلی' end,
      'فعالیت شما در «' || coalesce(NEW.job_title, NEW.job_id) || '» به پایان رسید.',
      null, NEW.id::text
    );
  end if;
  return NEW;
end;
$function$;
revoke all on function public._trg_notify_job_history_v1() from public, anon, authenticated;

do $$
begin
  if to_regclass('public.player_job_history') is not null then
    drop trigger if exists trg_notify_job_history_v1 on public.player_job_history;
    create trigger trg_notify_job_history_v1
      after insert or update of is_current on public.player_job_history
      for each row execute function public._trg_notify_job_history_v1();
  end if;
end $$;

create or replace function public.mark_notifications_read_v1(p_ids uuid[] default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_cnt integer := 0;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_ids is null or array_length(p_ids, 1) is null then
    update public.player_notifications set is_read = true where user_id = v_user and is_read = false;
  else
    update public.player_notifications set is_read = true where user_id = v_user and id = any(p_ids) and is_read = false;
  end if;
  get diagnostics v_cnt = row_count;
  return v_cnt;
end;
$function$;
revoke all on function public.mark_notifications_read_v1(uuid[]) from public, anon;
grant execute on function public.mark_notifications_read_v1(uuid[]) to authenticated;

create or replace function public.clear_notifications_v1()
returns integer
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_cnt integer := 0;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  delete from public.player_notifications where user_id = v_user;
  get diagnostics v_cnt = row_count;
  return v_cnt;
end;
$function$;
revoke all on function public.clear_notifications_v1() from public, anon;
grant execute on function public.clear_notifications_v1() to authenticated;

-- ============================================================================
-- 2. Contacts, Blocking & Realtime Private Messages
-- ============================================================================
create table if not exists public.player_blocks (
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

alter table public.player_blocks enable row level security;
revoke all on public.player_blocks from public, anon, authenticated;
grant select on public.player_blocks to authenticated;

drop policy if exists player_blocks_read_own on public.player_blocks;
create policy player_blocks_read_own on public.player_blocks
  for select to authenticated using (blocker_id = (select auth.uid()));

create table if not exists public.direct_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 1000),
  is_read boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  check (sender_id <> recipient_id)
);

create index if not exists direct_messages_pair_idx
  on public.direct_messages (least(sender_id, recipient_id), greatest(sender_id, recipient_id), created_at desc);
create index if not exists direct_messages_recipient_unread_idx
  on public.direct_messages (recipient_id, is_read, created_at desc);

alter table public.direct_messages enable row level security;
revoke all on public.direct_messages from public, anon, authenticated;
grant select on public.direct_messages to authenticated;

drop policy if exists direct_messages_read_participant on public.direct_messages;
create policy direct_messages_read_participant on public.direct_messages
  for select to authenticated
  using (sender_id = (select auth.uid()) or recipient_id = (select auth.uid()));

-- Add realtime tables safely
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'direct_messages'
    ) then
      alter publication supabase_realtime add table public.direct_messages;
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'player_notifications'
    ) then
      alter publication supabase_realtime add table public.player_notifications;
    end if;
  end if;
end $$;

create or replace function public.list_mobile_contacts_v1(p_search text default '')
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_q text := lower(trim(coalesce(p_search, '')));
  v_has_presence boolean := (to_regclass('public.player_presence') is not null);
  v_contacts jsonb := '[]'::jsonb;
  v_total integer := 0;
  v_online integer := 0;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;

  with peers as (
    select
      case when f.requester_id = v_user then f.addressee_id else f.requester_id end as peer_id,
      f.id as friendship_id,
      f.status as friendship_status
    from public.player_friendships f
    where (f.requester_id = v_user or f.addressee_id = v_user)
      and f.status = 'accepted'
  ),
  enriched as (
    select
      pr.id as user_id,
      coalesce(nullif(trim(pr.full_name), ''), pr.username, 'PLAYER') as display_name,
      coalesce(pr.username, 'PLAYER') as username,
      pr.avatar_url,
      coalesce(pr.level, 1) as level,
      p.friendship_id,
      exists (
        select 1 from public.player_blocks b
        where b.blocker_id = v_user and b.blocked_id = pr.id
      ) as is_blocked,
      case
        when pr.updated_at >= now() - interval '5 minutes' then true
        else false
      end as is_online,
      pr.updated_at as last_seen_at,
      (
        select count(*)::int from public.direct_messages dm
        where dm.sender_id = pr.id and dm.recipient_id = v_user and dm.is_read = false
      ) as unread_count,
      (
        select dm.body from public.direct_messages dm
        where (dm.sender_id = v_user and dm.recipient_id = pr.id)
           or (dm.sender_id = pr.id and dm.recipient_id = v_user)
        order by dm.created_at desc limit 1
      ) as last_message,
      (
        select dm.created_at from public.direct_messages dm
        where (dm.sender_id = v_user and dm.recipient_id = pr.id)
           or (dm.sender_id = pr.id and dm.recipient_id = v_user)
        order by dm.created_at desc limit 1
      ) as last_message_at
    from peers p
    join public.profiles pr on pr.id = p.peer_id
    where v_q = ''
       or lower(coalesce(pr.username, '')) like '%' || v_q || '%'
       or lower(coalesce(pr.full_name, '')) like '%' || v_q || '%'
  )
  select
    count(*)::int,
    count(*) filter (where is_online)::int,
    coalesce(jsonb_agg(jsonb_build_object(
      'user_id', user_id,
      'display_name', display_name,
      'username', username,
      'avatar_url', avatar_url,
      'level', level,
      'friendship_id', friendship_id,
      'is_blocked', is_blocked,
      'is_online', is_online,
      'last_seen_at', last_seen_at,
      'unread_count', unread_count,
      'last_message', last_message,
      'last_message_at', last_message_at
    ) order by is_online desc, coalesce(last_message_at, last_seen_at) desc nulls last), '[]'::jsonb)
  into v_total, v_online, v_contacts
  from enriched;

  return jsonb_build_object(
    'total_count', coalesce(v_total, 0),
    'online_count', coalesce(v_online, 0),
    'contacts', coalesce(v_contacts, '[]'::jsonb)
  );
end;
$function$;
revoke all on function public.list_mobile_contacts_v1(text) from public, anon;
grant execute on function public.list_mobile_contacts_v1(text) to authenticated;

create or replace function public.send_direct_message_v1(p_recipient_id uuid, p_body text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_sender uuid := auth.uid();
  v_body text := trim(coalesce(p_body, ''));
  v_row public.direct_messages%rowtype;
  v_sender_name text;
begin
  if v_sender is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_recipient_id is null or p_recipient_id = v_sender then raise exception 'INVALID_RECIPIENT'; end if;
  if char_length(v_body) < 1 or char_length(v_body) > 1000 then raise exception 'INVALID_MESSAGE_LENGTH'; end if;
  if not exists (select 1 from public.profiles where id = p_recipient_id) then raise exception 'PLAYER_NOT_FOUND'; end if;

  if exists (
    select 1 from public.player_blocks
    where (blocker_id = v_sender and blocked_id = p_recipient_id)
       or (blocker_id = p_recipient_id and blocked_id = v_sender)
  ) then
    raise exception 'USER_BLOCKED';
  end if;

  insert into public.direct_messages(sender_id, recipient_id, body)
  values (v_sender, p_recipient_id, v_body)
  returning * into v_row;

  select coalesce(username, 'بازیکن') into v_sender_name from public.profiles where id = v_sender;
  perform public._push_notification_v1(
    p_recipient_id,
    'system',
    'پیام خصوصی از ' || coalesce(v_sender_name, 'بازیکن'),
    left(v_body, 140),
    'dm',
    v_sender::text
  );

  return to_jsonb(v_row);
end;
$function$;
revoke all on function public.send_direct_message_v1(uuid, text) from public, anon;
grant execute on function public.send_direct_message_v1(uuid, text) to authenticated;

create or replace function public.mark_dm_read_v1(p_peer_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_cnt integer := 0;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_peer_id is null then return 0; end if;
  update public.direct_messages
  set is_read = true, read_at = now()
  where sender_id = p_peer_id and recipient_id = v_user and is_read = false;
  get diagnostics v_cnt = row_count;
  return v_cnt;
end;
$function$;
revoke all on function public.mark_dm_read_v1(uuid) from public, anon;
grant execute on function public.mark_dm_read_v1(uuid) to authenticated;

create or replace function public.remove_or_block_contact_v1(p_target_id uuid, p_action text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_target_id is null or p_target_id = v_user then raise exception 'INVALID_TARGET'; end if;

  if p_action = 'remove' then
    delete from public.player_friendships
    where least(requester_id, addressee_id) = least(v_user, p_target_id)
      and greatest(requester_id, addressee_id) = greatest(v_user, p_target_id);
    return jsonb_build_object('ok', true, 'action', 'remove');
  elsif p_action = 'block' then
    insert into public.player_blocks(blocker_id, blocked_id)
    values (v_user, p_target_id)
    on conflict do nothing;
    return jsonb_build_object('ok', true, 'action', 'block');
  elsif p_action = 'unblock' then
    delete from public.player_blocks where blocker_id = v_user and blocked_id = p_target_id;
    return jsonb_build_object('ok', true, 'action', 'unblock');
  end if;

  raise exception 'INVALID_ACTION';
end;
$function$;
revoke all on function public.remove_or_block_contact_v1(uuid, text) from public, anon;
grant execute on function public.remove_or_block_contact_v1(uuid, text) to authenticated;

-- ============================================================================
-- 3. Mobile Bank Wrappers (Reuses existing bank tables & RPCs; LV. 4+ gate)
-- ============================================================================
create or replace function public.get_mobile_bank_dashboard_v1(p_limit integer default 5)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_prof record;
  v_wallet record;
  v_txs jsonb := '[]'::jsonb;
  v_lim integer := greatest(1, least(100, coalesce(p_limit, 5)));
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if public._nx_player_level_v1(v_user) < 4 then raise exception 'LEVEL_REQUIRED_4'; end if;

  select username, full_name, bank_account_number, level
  into v_prof from public.profiles where id = v_user;

  select balance, bank_account_balance, crypto_usd_balance
  into v_wallet from public.player_wallets where user_id = v_user;

  if to_regclass('public.bank_transactions') is not null then
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', t.id,
      'transaction_type', t.transaction_type,
      'amount', t.amount,
      'balance_after', t.balance_after,
      'metadata', t.metadata,
      'created_at', t.created_at,
      'counterparty', coalesce(
        (select username from public.profiles where id = nullif(t.metadata->>'recipient','')::uuid),
        (select username from public.profiles where id = nullif(t.metadata->>'sender','')::uuid),
        null
      )
    ) order by t.created_at desc), '[]'::jsonb)
    into v_txs
    from (
      select * from public.bank_transactions
      where user_id = v_user
      order by created_at desc
      limit v_lim
    ) t;
  end if;

  return jsonb_build_object(
    'account_holder', coalesce(nullif(trim(v_prof.full_name), ''), v_prof.username, 'PLAYER'),
    'username', v_prof.username,
    'bank_account_number', v_prof.bank_account_number,
    'bank_account_balance', coalesce(v_wallet.bank_account_balance, 0),
    'wallet_balance', coalesce(v_wallet.balance, 0),
    'crypto_usd_balance', coalesce(v_wallet.crypto_usd_balance, 0),
    'transactions', v_txs
  );
end;
$function$;
revoke all on function public.get_mobile_bank_dashboard_v1(integer) from public, anon;
grant execute on function public.get_mobile_bank_dashboard_v1(integer) to authenticated;

create or replace function public.mobile_bank_transfer_v1(
  p_account_number text,
  p_amount bigint,
  p_request_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if public._nx_player_level_v1(v_user) < 4 then raise exception 'LEVEL_REQUIRED_4'; end if;
  return public.bank_transfer_by_account_v1(p_account_number, p_amount, p_request_id);
end;
$function$;
revoke all on function public.mobile_bank_transfer_v1(text, bigint, uuid) from public, anon;
grant execute on function public.mobile_bank_transfer_v1(text, bigint, uuid) to authenticated;

-- ============================================================================
-- 4. Nexora Market (Vehicles & Real Estate — atomic real ownership; LV. 3+ gate)
-- ============================================================================
create table if not exists public.market_listings (
  id uuid primary key default gen_random_uuid(),
  asset_type text not null check (asset_type in ('vehicle','property')),
  asset_id uuid not null,
  seller_id uuid not null references auth.users(id) on delete cascade,
  buyer_id uuid references auth.users(id) on delete set null,
  asking_price bigint not null check (asking_price > 0),
  title text not null,
  description text default '',
  meta jsonb not null default '{}'::jsonb,
  status text not null default 'active' check (status in ('active','sold','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  sold_at timestamptz
);

create unique index if not exists market_listings_active_asset_uidx
  on public.market_listings (asset_type, asset_id) where status = 'active';
create index if not exists market_listings_type_status_idx
  on public.market_listings (asset_type, status, created_at desc);

alter table public.market_listings enable row level security;
revoke all on public.market_listings from public, anon, authenticated;
grant select on public.market_listings to authenticated;

drop policy if exists market_listings_read_auth on public.market_listings;
create policy market_listings_read_auth on public.market_listings
  for select to authenticated using (status = 'active' or seller_id = (select auth.uid()) or buyer_id = (select auth.uid()));

create table if not exists public.market_offers (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.market_listings(id) on delete cascade,
  buyer_id uuid not null references auth.users(id) on delete cascade,
  offer_price bigint not null check (offer_price > 0),
  message text default '',
  status text not null default 'pending' check (status in ('pending','accepted','rejected','cancelled')),
  created_at timestamptz not null default now(),
  responded_at timestamptz
);

create index if not exists market_offers_listing_idx on public.market_offers (listing_id, status, created_at desc);
alter table public.market_offers enable row level security;
revoke all on public.market_offers from public, anon, authenticated;
grant select on public.market_offers to authenticated;

drop policy if exists market_offers_read_participants on public.market_offers;
create policy market_offers_read_participants on public.market_offers
  for select to authenticated
  using (
    buyer_id = (select auth.uid())
    or exists (select 1 from public.market_listings l where l.id = market_offers.listing_id and l.seller_id = (select auth.uid()))
  );

create or replace function public.list_market_listings_v1(
  p_asset_type text default 'vehicle',
  p_search text default '',
  p_max_price bigint default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_q text := lower(trim(coalesce(p_search, '')));
  v_out jsonb := '[]'::jsonb;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if public._nx_player_level_v1(v_user) < 3 then raise exception 'LEVEL_REQUIRED_3'; end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', l.id,
    'asset_type', l.asset_type,
    'asset_id', l.asset_id,
    'seller_id', l.seller_id,
    'seller_username', coalesce(p.username, 'PLAYER'),
    'seller_level', coalesce(p.level, 1),
    'asking_price', l.asking_price,
    'title', l.title,
    'description', l.description,
    'meta', l.meta,
    'status', l.status,
    'created_at', l.created_at,
    'is_mine', (l.seller_id = v_user),
    'pending_offers_count', (
      select count(*)::int from public.market_offers o where o.listing_id = l.id and o.status = 'pending'
    )
  ) order by l.created_at desc), '[]'::jsonb)
  into v_out
  from public.market_listings l
  left join public.profiles p on p.id = l.seller_id
  where l.status = 'active'
    and (p_asset_type is null or p_asset_type = 'all' or l.asset_type = p_asset_type)
    and (p_max_price is null or p_max_price <= 0 or l.asking_price <= p_max_price)
    and (
      v_q = ''
      or lower(l.title) like '%' || v_q || '%'
      or lower(coalesce(l.meta::text, '')) like '%' || v_q || '%'
      or lower(coalesce(p.username, '')) like '%' || v_q || '%'
    );

  return v_out;
end;
$function$;
revoke all on function public.list_market_listings_v1(text, text, bigint) from public, anon;
grant execute on function public.list_market_listings_v1(text, text, bigint) to authenticated;

create or replace function public.create_market_listing_v1(
  p_asset_type text,
  p_asset_id uuid,
  p_asking_price bigint,
  p_description text default ''
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_veh record;
  v_unit record;
  v_bldg record;
  v_title text;
  v_meta jsonb := '{}'::jsonb;
  v_id uuid;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if public._nx_player_level_v1(v_user) < 3 then raise exception 'LEVEL_REQUIRED_3'; end if;
  if p_asking_price is null or p_asking_price <= 0 then raise exception 'INVALID_PRICE'; end if;

  if p_asset_type = 'vehicle' then
    select * into v_veh from public.player_vehicles where id = p_asset_id for update;
    if not found or v_veh.owner_id <> v_user then raise exception 'NOT_ASSET_OWNER'; end if;
    if coalesce(v_veh.status, 'parked') = 'sold' then raise exception 'ASSET_NOT_AVAILABLE'; end if;
    v_title := coalesce(v_veh.make_model, 'Vehicle');
    v_meta := jsonb_build_object(
      'make_model', v_veh.make_model,
      'plate', v_veh.plate,
      'condition_percent', coalesce(v_veh.condition_percent, 100),
      'base_price', coalesce(v_veh.base_price, 0),
      'image', '/management/card-parking.jpg'
    );
  elsif p_asset_type = 'property' then
    select * into v_unit from public.residential_units where id = p_asset_id for update;
    if not found or v_unit.owner_id <> v_user then raise exception 'NOT_ASSET_OWNER'; end if;
    select name, neighborhood, building_number, building_type
      into v_bldg from public.residential_buildings where id = v_unit.building_id;
    v_title := coalesce(v_bldg.name, 'Building') || ' · واحد ' || coalesce(v_unit.unit_number::text, '');
    v_meta := jsonb_build_object(
      'building_id', v_unit.building_id,
      'building_name', v_bldg.name,
      'neighborhood', v_bldg.neighborhood,
      'building_number', v_bldg.building_number,
      'property_use', coalesce(v_unit.property_use, 'residential'),
      'floor_number', v_unit.floor_number,
      'unit_number', v_unit.unit_number,
      'base_price', coalesce(v_unit.price, 0),
      'image', '/management/card-real-estate.jpg'
    );
  else
    raise exception 'INVALID_ASSET_TYPE';
  end if;

  if exists (
    select 1 from public.market_listings
    where asset_type = p_asset_type and asset_id = p_asset_id and status = 'active'
  ) then
    raise exception 'LISTING_ALREADY_ACTIVE';
  end if;

  insert into public.market_listings(asset_type, asset_id, seller_id, asking_price, title, description, meta)
  values (p_asset_type, p_asset_id, v_user, p_asking_price, v_title, left(coalesce(p_description, ''), 400), v_meta)
  returning id into v_id;

  return jsonb_build_object('ok', true, 'listing_id', v_id, 'title', v_title);
end;
$function$;
revoke all on function public.create_market_listing_v1(text, uuid, bigint, text) from public, anon;
grant execute on function public.create_market_listing_v1(text, uuid, bigint, text) to authenticated;

create or replace function public.update_market_listing_v1(
  p_listing_id uuid,
  p_asking_price bigint,
  p_description text default ''
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_l public.market_listings%rowtype;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if public._nx_player_level_v1(v_user) < 3 then raise exception 'LEVEL_REQUIRED_3'; end if;
  if p_asking_price is null or p_asking_price <= 0 then raise exception 'INVALID_PRICE'; end if;

  select * into v_l from public.market_listings where id = p_listing_id for update;
  if not found or v_l.status <> 'active' then raise exception 'LISTING_NOT_ACTIVE'; end if;
  if v_l.seller_id <> v_user then raise exception 'NOT_LISTING_OWNER'; end if;

  update public.market_listings
  set asking_price = p_asking_price, description = left(coalesce(p_description, ''), 400), updated_at = now()
  where id = v_l.id;
  return jsonb_build_object('ok', true, 'listing_id', v_l.id);
end;
$function$;
revoke all on function public.update_market_listing_v1(uuid, bigint, text) from public, anon;
grant execute on function public.update_market_listing_v1(uuid, bigint, text) to authenticated;

create or replace function public.cancel_market_listing_v1(p_listing_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_l public.market_listings%rowtype;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_l from public.market_listings where id = p_listing_id for update;
  if not found or v_l.status <> 'active' then raise exception 'LISTING_NOT_ACTIVE'; end if;
  if v_l.seller_id <> v_user then raise exception 'NOT_LISTING_OWNER'; end if;

  update public.market_listings set status = 'cancelled', updated_at = now() where id = v_l.id;
  update public.market_offers set status = 'cancelled', responded_at = now() where listing_id = v_l.id and status = 'pending';
  return jsonb_build_object('ok', true);
end;
$function$;
revoke all on function public.cancel_market_listing_v1(uuid) from public, anon;
grant execute on function public.cancel_market_listing_v1(uuid) to authenticated;

create or replace function public.submit_market_offer_v1(
  p_listing_id uuid,
  p_offer_price bigint,
  p_message text default ''
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_buyer uuid := auth.uid();
  v_l public.market_listings%rowtype;
  v_oid uuid;
  v_buyer_name text;
begin
  if v_buyer is null then raise exception 'AUTH_REQUIRED'; end if;
  if public._nx_player_level_v1(v_buyer) < 3 then raise exception 'LEVEL_REQUIRED_3'; end if;
  if p_offer_price is null or p_offer_price <= 0 then raise exception 'INVALID_PRICE'; end if;

  select * into v_l from public.market_listings where id = p_listing_id for update;
  if not found or v_l.status <> 'active' then raise exception 'LISTING_NOT_ACTIVE'; end if;
  if v_l.seller_id = v_buyer then raise exception 'CANNOT_BUY_OWN_LISTING'; end if;

  insert into public.market_offers(listing_id, buyer_id, offer_price, message)
  values (v_l.id, v_buyer, p_offer_price, left(coalesce(p_message, ''), 240))
  returning id into v_oid;

  select coalesce(username, 'بازیکن') into v_buyer_name from public.profiles where id = v_buyer;
  perform public._push_notification_v1(
    v_l.seller_id, 'market', 'پیشنهاد خرید جدید',
    coalesce(v_buyer_name, 'بازیکن') || ' برای «' || v_l.title || '» مبلغ $' || to_char(p_offer_price, 'FM999,999,999,999') || ' پیشنهاد داد.',
    'market_offer', v_oid::text
  );

  return jsonb_build_object('ok', true, 'offer_id', v_oid);
end;
$function$;
revoke all on function public.submit_market_offer_v1(uuid, bigint, text) from public, anon;
grant execute on function public.submit_market_offer_v1(uuid, bigint, text) to authenticated;

create or replace function public.buy_market_listing_now_v1(
  p_listing_id uuid,
  p_request_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_buyer uuid := auth.uid();
  v_l public.market_listings%rowtype;
  v_lock uuid;
  v_bw public.player_wallets%rowtype;
  v_sw public.player_wallets%rowtype;
  v_price bigint;
  v_k text;
begin
  if v_buyer is null then raise exception 'AUTH_REQUIRED'; end if;
  if public._nx_player_level_v1(v_buyer) < 3 then raise exception 'LEVEL_REQUIRED_3'; end if;
  if p_request_id is null then raise exception 'INVALID_REQUEST'; end if;

  select * into v_l from public.market_listings where id = p_listing_id for update;
  if not found or v_l.status <> 'active' then raise exception 'LISTING_NOT_ACTIVE'; end if;
  if v_l.seller_id = v_buyer then raise exception 'CANNOT_BUY_OWN_LISTING'; end if;

  v_price := v_l.asking_price;

  -- Deterministic lock order prevents deadlocks & double-spend.
  for v_lock in select x from unnest(array[v_buyer, v_l.seller_id]) as t(x) order by x loop
    perform 1 from public.player_wallets where user_id = v_lock for update;
  end loop;

  select * into v_bw from public.player_wallets where user_id = v_buyer;
  select * into v_sw from public.player_wallets where user_id = v_l.seller_id;
  if coalesce(v_bw.bank_account_balance, 0) < v_price then
    raise exception 'NOT_ENOUGH_BANK_BALANCE';
  end if;

  -- Atomically verify & transfer REAL ownership.
  if v_l.asset_type = 'vehicle' then
    update public.player_vehicles set owner_id = v_buyer, status = 'parked'
    where id = v_l.asset_id and owner_id = v_l.seller_id;
    if not found then raise exception 'ASSET_OWNERSHIP_CHANGED'; end if;
  elsif v_l.asset_type = 'property' then
    update public.residential_units set owner_id = v_buyer, for_sale = false, for_sale_price = null
    where id = v_l.asset_id and owner_id = v_l.seller_id;
    if not found then raise exception 'ASSET_OWNERSHIP_CHANGED'; end if;
  else
    raise exception 'INVALID_ASSET_TYPE';
  end if;

  update public.player_wallets set bank_account_balance = bank_account_balance - v_price, updated_at = now()
  where user_id = v_buyer returning * into v_bw;
  update public.player_wallets set bank_account_balance = bank_account_balance + v_price, updated_at = now()
  where user_id = v_l.seller_id returning * into v_sw;

  v_k := 'mobile:market_buy:' || p_request_id::text;
  if to_regclass('public.bank_transactions') is not null then
    insert into public.bank_transactions(user_id, transaction_type, amount, balance_after, idempotency_key, reference_id, metadata)
    values
      (v_buyer, 'market_buy', -v_price, v_bw.bank_account_balance, v_k || ':b', v_l.id::text, jsonb_build_object('listing_id', v_l.id, 'title', v_l.title)),
      (v_l.seller_id, 'market_sell', v_price, v_sw.bank_account_balance, v_k || ':s', v_l.id::text, jsonb_build_object('listing_id', v_l.id, 'title', v_l.title))
    on conflict do nothing;
  end if;

  update public.market_listings set status = 'sold', buyer_id = v_buyer, sold_at = now(), updated_at = now()
  where id = v_l.id;
  update public.market_offers set status = 'rejected', responded_at = now()
  where listing_id = v_l.id and status = 'pending';

  perform public._push_notification_v1(v_l.seller_id, 'market', 'فروش موفق آگهی', '«' || v_l.title || '» به مبلغ $' || to_char(v_price, 'FM999,999,999,999') || ' فروخته شد.', null, v_l.id::text);
  perform public._push_notification_v1(v_buyer, 'market', 'خرید موفق', 'مالکیت «' || v_l.title || '» با موفقیت به شما منتقل شد.', null, v_l.id::text);

  return jsonb_build_object('ok', true, 'listing_id', v_l.id, 'bank_account_balance', v_bw.bank_account_balance);
end;
$function$;
revoke all on function public.buy_market_listing_now_v1(uuid, uuid) from public, anon;
grant execute on function public.buy_market_listing_now_v1(uuid, uuid) to authenticated;

-- ============================================================================
-- 5. Crypto Wallet & Market (Internal Pricing Engine + Holdings; LV. 5+ gate)
-- ============================================================================
create table if not exists public.crypto_assets (
  symbol text primary key,
  name_fa text not null,
  name_en text not null,
  current_price numeric(18,6) not null check (current_price > 0),
  open_24h_price numeric(18,6) not null check (open_24h_price > 0),
  volatility numeric(8,6) not null default 0.015,
  min_price numeric(18,6) not null check (min_price > 0),
  max_price numeric(18,6) not null check (max_price > 0),
  sort_order integer not null default 1,
  updated_at timestamptz not null default now()
);

alter table public.crypto_assets enable row level security;
revoke all on public.crypto_assets from public, anon, authenticated;
grant select on public.crypto_assets to authenticated;
drop policy if exists crypto_assets_read_auth on public.crypto_assets;
create policy crypto_assets_read_auth on public.crypto_assets for select to authenticated using (true);

insert into public.crypto_assets(symbol, name_fa, name_en, current_price, open_24h_price, volatility, min_price, max_price, sort_order)
values
  ('BTC', 'بیت‌کوین', 'Bitcoin', 96420.50, 94160.64, 0.018000, 42000.00, 180000.00, 1),
  ('USDT', 'تتر', 'Tether', 1.000000, 0.999400, 0.000800, 0.995000, 1.005000, 2),
  ('NC', 'نکسورا کوین', 'Nexora Coin', 3.450000, 3.513000, 0.032000, 0.800000, 25.000000, 3)
on conflict (symbol) do nothing;

create table if not exists public.crypto_price_history (
  id bigserial primary key,
  symbol text not null references public.crypto_assets(symbol) on delete cascade,
  price numeric(18,6) not null check (price > 0),
  recorded_at timestamptz not null default now()
);
create index if not exists crypto_price_history_sym_time_idx
  on public.crypto_price_history (symbol, recorded_at desc);

alter table public.crypto_price_history enable row level security;
revoke all on public.crypto_price_history from public, anon, authenticated;
grant select on public.crypto_price_history to authenticated;
drop policy if exists crypto_price_history_read_auth on public.crypto_price_history;
create policy crypto_price_history_read_auth on public.crypto_price_history for select to authenticated using (true);

-- Seed initial historical curves only when empty
do $$
declare
  i integer;
begin
  if not exists (select 1 from public.crypto_price_history limit 1) then
    for i in 1..24 loop
      insert into public.crypto_price_history(symbol, price, recorded_at) values
        ('BTC', round((94160 + (i * 94) + sin(i * 0.7) * 650)::numeric, 2), now() - make_interval(hours => 24 - i)),
        ('USDT', round((1.0 + sin(i * 0.9) * 0.0008)::numeric, 6), now() - make_interval(hours => 24 - i)),
        ('NC', round((3.51 - (i * 0.0025) + cos(i * 0.8) * 0.08)::numeric, 4), now() - make_interval(hours => 24 - i));
    end loop;
  end if;
end $$;

create table if not exists public.player_crypto_holdings (
  user_id uuid not null references auth.users(id) on delete cascade,
  symbol text not null references public.crypto_assets(symbol) on delete cascade,
  quantity numeric(24,8) not null default 0 check (quantity >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, symbol)
);

alter table public.player_crypto_holdings enable row level security;
revoke all on public.player_crypto_holdings from public, anon, authenticated;
grant select on public.player_crypto_holdings to authenticated;
drop policy if exists player_crypto_holdings_read_own on public.player_crypto_holdings;
create policy player_crypto_holdings_read_own on public.player_crypto_holdings
  for select to authenticated using (user_id = (select auth.uid()));

create table if not exists public.crypto_trades (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  symbol text not null references public.crypto_assets(symbol),
  side text not null check (side in ('buy','sell')),
  quantity numeric(24,8) not null check (quantity > 0),
  unit_price numeric(18,6) not null check (unit_price > 0),
  gross_usd numeric(18,2) not null check (gross_usd >= 0),
  fee_usd numeric(18,2) not null default 0 check (fee_usd >= 0),
  total_usd numeric(18,2) not null check (total_usd >= 0),
  request_id uuid not null,
  created_at timestamptz not null default now(),
  unique (user_id, request_id)
);

-- Idempotency ledger for bank <-> crypto cash transfers.
create table if not exists public.crypto_wallet_transfers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null,
  direction text not null check (direction in ('deposit','withdraw')),
  amount bigint not null check (amount > 0),
  created_at timestamptz not null default now(),
  unique (user_id, request_id)
);
alter table public.crypto_wallet_transfers enable row level security;
revoke all on public.crypto_wallet_transfers from public, anon, authenticated;

alter table public.crypto_trades enable row level security;
revoke all on public.crypto_trades from public, anon, authenticated;
grant select on public.crypto_trades to authenticated;
drop policy if exists crypto_trades_read_own on public.crypto_trades;
create policy crypto_trades_read_own on public.crypto_trades
  for select to authenticated using (user_id = (select auth.uid()));

-- Internal server-authoritative pricing engine tick (lazy bounded random walk).
create or replace function public._refresh_crypto_prices_v1()
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_a public.crypto_assets%rowtype;
  v_delta numeric;
  v_next numeric;
begin
  for v_a in select * from public.crypto_assets where updated_at < now() - interval '60 seconds' for update loop
    v_delta := ((random() * 2.0) - 1.0) * v_a.volatility;
    v_next := greatest(v_a.min_price, least(v_a.max_price, round((v_a.current_price * (1.0 + v_delta))::numeric, 6)));
    update public.crypto_assets set current_price = v_next, updated_at = now() where symbol = v_a.symbol;
    insert into public.crypto_price_history(symbol, price) values (v_a.symbol, v_next);
  end loop;
end;
$function$;
revoke all on function public._refresh_crypto_prices_v1() from public, anon, authenticated;

create or replace function public.get_crypto_dashboard_v1(p_timeframe text default '24H')
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_wallet record;
  v_assets jsonb := '[]'::jsonb;
  v_trades jsonb := '[]'::jsonb;
  v_total_usd numeric := 0;
  v_prev_usd numeric := 0;
  v_interval interval;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if public._nx_player_level_v1(v_user) < 5 then raise exception 'LEVEL_REQUIRED_5'; end if;

  perform public._refresh_crypto_prices_v1();

  v_interval := case upper(coalesce(p_timeframe, '24H'))
    when '1H' then interval '1 hour'
    when '1W' then interval '7 days'
    when '1M' then interval '30 days'
    when '1Y' then interval '365 days'
    else interval '24 hours'
  end;

  select coalesce(bank_account_balance, 0) as bank_account_balance,
         coalesce(crypto_usd_balance, 0) as crypto_usd_balance
  into v_wallet
  from public.player_wallets where user_id = v_user;

  select
    coalesce(sum(coalesce(h.quantity, 0) * a.current_price), 0),
    coalesce(sum(coalesce(h.quantity, 0) * a.open_24h_price), 0),
    coalesce(jsonb_agg(jsonb_build_object(
      'symbol', a.symbol,
      'name_fa', a.name_fa,
      'name_en', a.name_en,
      'current_price', a.current_price,
      'open_24h_price', a.open_24h_price,
      'change_pct', round(((a.current_price - a.open_24h_price) / nullif(a.open_24h_price, 0) * 100)::numeric, 2),
      'holding_qty', coalesce(h.quantity, 0),
      'holding_usd', round((coalesce(h.quantity, 0) * a.current_price)::numeric, 2),
      'history', coalesce((
        select jsonb_agg(ph.price order by ph.recorded_at asc)
        from (
          select price, recorded_at from public.crypto_price_history
          where symbol = a.symbol and recorded_at >= now() - v_interval
          order by recorded_at desc limit 36
        ) ph
      ), jsonb_build_array(a.open_24h_price, a.current_price))
    ) order by a.sort_order asc), '[]'::jsonb)
  into v_total_usd, v_prev_usd, v_assets
  from public.crypto_assets a
  left join public.player_crypto_holdings h on h.symbol = a.symbol and h.user_id = v_user;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', t.id, 'symbol', t.symbol, 'side', t.side,
    'quantity', t.quantity, 'unit_price', t.unit_price,
    'gross_usd', t.gross_usd, 'fee_usd', t.fee_usd, 'total_usd', t.total_usd,
    'created_at', t.created_at
  ) order by t.created_at desc), '[]'::jsonb)
  into v_trades
  from (select * from public.crypto_trades where user_id = v_user order by created_at desc limit 15) t;

  return jsonb_build_object(
    'bank_account_balance', coalesce(v_wallet.bank_account_balance, 0),
    'crypto_usd_balance', coalesce(v_wallet.crypto_usd_balance, 0),
    'portfolio_usd', round(v_total_usd::numeric, 2),
    'portfolio_change_usd', round((v_total_usd - v_prev_usd)::numeric, 2),
    'portfolio_change_pct', case when v_prev_usd > 0 then round(((v_total_usd - v_prev_usd) / v_prev_usd * 100)::numeric, 2) else 0 end,
    'assets', v_assets,
    'trades', v_trades
  );
end;
$function$;
revoke all on function public.get_crypto_dashboard_v1(text) from public, anon;
grant execute on function public.get_crypto_dashboard_v1(text) to authenticated;

create or replace function public.crypto_transfer_usd_v1(
  p_direction text,
  p_amount bigint,
  p_request_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_w public.player_wallets%rowtype;
  v_existing public.crypto_wallet_transfers%rowtype;
  v_k text;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if public._nx_player_level_v1(v_user) < 5 then raise exception 'LEVEL_REQUIRED_5'; end if;
  if p_request_id is null or p_amount is null or p_amount <= 0 then raise exception 'INVALID_AMOUNT'; end if;
  if p_direction not in ('deposit','withdraw') then raise exception 'INVALID_DIRECTION'; end if;

  select * into v_w from public.player_wallets where user_id = v_user for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;

  select * into v_existing from public.crypto_wallet_transfers
  where user_id = v_user and request_id = p_request_id;
  if found then
    if v_existing.direction <> p_direction or v_existing.amount <> p_amount then
      raise exception 'IDEMPOTENCY_KEY_REUSED';
    end if;
    return jsonb_build_object('ok', true, 'replayed', true,
      'bank_account_balance', v_w.bank_account_balance,
      'crypto_usd_balance', v_w.crypto_usd_balance);
  end if;

  v_k := 'mobile:crypto_usd:' || p_request_id::text;

  if p_direction = 'deposit' then
    if coalesce(v_w.bank_account_balance, 0) < p_amount then raise exception 'NOT_ENOUGH_BANK_BALANCE'; end if;
    update public.player_wallets
    set bank_account_balance = bank_account_balance - p_amount,
        crypto_usd_balance = coalesce(crypto_usd_balance, 0) + p_amount,
        updated_at = now()
    where user_id = v_user returning * into v_w;
    if to_regclass('public.bank_transactions') is not null then
      insert into public.bank_transactions(user_id, transaction_type, amount, balance_after, idempotency_key, reference_id, metadata)
      values (v_user, 'crypto_deposit', -p_amount, v_w.bank_account_balance, v_k, p_request_id::text, '{}'::jsonb)
      on conflict do nothing;
    end if;
  elsif p_direction = 'withdraw' then
    if coalesce(v_w.crypto_usd_balance, 0) < p_amount then raise exception 'NOT_ENOUGH_CRYPTO_USD'; end if;
    update public.player_wallets
    set crypto_usd_balance = crypto_usd_balance - p_amount,
        bank_account_balance = bank_account_balance + p_amount,
        updated_at = now()
    where user_id = v_user returning * into v_w;
    if to_regclass('public.bank_transactions') is not null then
      insert into public.bank_transactions(user_id, transaction_type, amount, balance_after, idempotency_key, reference_id, metadata)
      values (v_user, 'crypto_withdraw', p_amount, v_w.bank_account_balance, v_k, p_request_id::text, '{}'::jsonb)
      on conflict do nothing;
    end if;
  else
    raise exception 'INVALID_DIRECTION';
  end if;

  insert into public.crypto_wallet_transfers(user_id, request_id, direction, amount)
  values (v_user, p_request_id, p_direction, p_amount);

  return jsonb_build_object(
    'ok', true,
    'replayed', false,
    'bank_account_balance', v_w.bank_account_balance,
    'crypto_usd_balance', v_w.crypto_usd_balance
  );
end;
$function$;
revoke all on function public.crypto_transfer_usd_v1(text, bigint, uuid) from public, anon;
grant execute on function public.crypto_transfer_usd_v1(text, bigint, uuid) to authenticated;

create or replace function public.trade_crypto_v1(
  p_symbol text,
  p_side text,
  p_usd_amount numeric,
  p_use_bank boolean,
  p_request_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_a public.crypto_assets%rowtype;
  v_w public.player_wallets%rowtype;
  v_h public.player_crypto_holdings%rowtype;
  v_existing public.crypto_trades%rowtype;
  v_qty numeric(24,8);
  v_gross numeric(18,2);
  v_fee numeric(18,2);
  v_total numeric(18,2);
  v_fee_rate constant numeric := 0.005; -- 0.5% trade fee
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if public._nx_player_level_v1(v_user) < 5 then raise exception 'LEVEL_REQUIRED_5'; end if;
  if p_request_id is null or p_usd_amount is null or p_usd_amount <= 0 then raise exception 'INVALID_AMOUNT'; end if;
  if p_side not in ('buy','sell') then raise exception 'INVALID_SIDE'; end if;

  select * into v_existing from public.crypto_trades where user_id = v_user and request_id = p_request_id;
  if found then
    return jsonb_build_object('ok', true, 'replayed', true, 'trade_id', v_existing.id);
  end if;

  perform public._refresh_crypto_prices_v1();

  select * into v_a from public.crypto_assets where symbol = upper(trim(p_symbol)) for share;
  if not found then raise exception 'ASSET_NOT_FOUND'; end if;

  select * into v_w from public.player_wallets where user_id = v_user for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;

  insert into public.player_crypto_holdings(user_id, symbol, quantity)
  values (v_user, v_a.symbol, 0) on conflict do nothing;

  select * into v_h from public.player_crypto_holdings where user_id = v_user and symbol = v_a.symbol for update;

  v_gross := round(p_usd_amount::numeric, 2);
  v_fee := round((v_gross * v_fee_rate)::numeric, 2);
  v_qty := round((v_gross / v_a.current_price)::numeric, 8);
  if v_qty <= 0 then raise exception 'INVALID_AMOUNT'; end if;

  if p_side = 'buy' then
    v_total := v_gross + v_fee;
    if coalesce(p_use_bank, false) then
      if coalesce(v_w.bank_account_balance, 0) < ceil(v_total) then raise exception 'NOT_ENOUGH_BANK_BALANCE'; end if;
      update public.player_wallets set bank_account_balance = bank_account_balance - ceil(v_total)::bigint, updated_at = now()
      where user_id = v_user returning * into v_w;
    else
      if coalesce(v_w.crypto_usd_balance, 0) < v_total then raise exception 'NOT_ENOUGH_CRYPTO_USD'; end if;
      update public.player_wallets set crypto_usd_balance = crypto_usd_balance - v_total, updated_at = now()
      where user_id = v_user returning * into v_w;
    end if;
    update public.player_crypto_holdings set quantity = quantity + v_qty, updated_at = now()
    where user_id = v_user and symbol = v_a.symbol returning * into v_h;
  else
    v_total := greatest(0, v_gross - v_fee);
    if v_h.quantity < v_qty then raise exception 'NOT_ENOUGH_CRYPTO_HOLDING'; end if;
    update public.player_crypto_holdings set quantity = quantity - v_qty, updated_at = now()
    where user_id = v_user and symbol = v_a.symbol returning * into v_h;
    update public.player_wallets set crypto_usd_balance = coalesce(crypto_usd_balance, 0) + v_total, updated_at = now()
    where user_id = v_user returning * into v_w;
  end if;

  insert into public.crypto_trades(user_id, symbol, side, quantity, unit_price, gross_usd, fee_usd, total_usd, request_id)
  values (v_user, v_a.symbol, p_side, v_qty, v_a.current_price, v_gross, v_fee, v_total, p_request_id);

  perform public._push_notification_v1(
    v_user, 'bank',
    case when p_side = 'buy' then 'خرید ارز دیجیتال' else 'فروش ارز دیجیتال' end,
    (case when p_side = 'buy' then 'خرید ' else 'فروش ' end) || v_qty::text || ' ' || v_a.symbol || ' به قیمت $' || to_char(v_a.current_price, 'FM999,999,999.00'),
    null, p_request_id::text
  );

  return jsonb_build_object(
    'ok', true,
    'symbol', v_a.symbol,
    'side', p_side,
    'quantity', v_qty,
    'unit_price', v_a.current_price,
    'fee_usd', v_fee,
    'total_usd', v_total,
    'holding_qty', v_h.quantity,
    'crypto_usd_balance', v_w.crypto_usd_balance,
    'bank_account_balance', v_w.bank_account_balance
  );
end;
$function$;
revoke all on function public.trade_crypto_v1(text, text, numeric, boolean, uuid) from public, anon;
grant execute on function public.trade_crypto_v1(text, text, numeric, boolean, uuid) to authenticated;

-- List offers received on the authenticated player's active listings.
create or replace function public.list_market_offers_for_me_v1()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_out jsonb := '[]'::jsonb;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if public._nx_player_level_v1(v_user) < 3 then raise exception 'LEVEL_REQUIRED_3'; end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', o.id,
    'listing_id', o.listing_id,
    'listing_title', l.title,
    'asset_type', l.asset_type,
    'asking_price', l.asking_price,
    'buyer_id', o.buyer_id,
    'buyer_username', coalesce(p.username, 'PLAYER'),
    'offer_price', o.offer_price,
    'message', o.message,
    'status', o.status,
    'created_at', o.created_at
  ) order by o.created_at desc), '[]'::jsonb)
  into v_out
  from public.market_offers o
  join public.market_listings l on l.id = o.listing_id
  left join public.profiles p on p.id = o.buyer_id
  where l.seller_id = v_user and o.status = 'pending' and l.status = 'active';

  return v_out;
end;
$function$;
revoke all on function public.list_market_offers_for_me_v1() from public, anon;
grant execute on function public.list_market_offers_for_me_v1() to authenticated;

-- Atomic accept/reject of a buyer's offer (transfers REAL ownership).
create or replace function public.respond_market_offer_v1(
  p_offer_id uuid,
  p_accept boolean,
  p_request_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_seller uuid := auth.uid();
  v_o public.market_offers%rowtype;
  v_l public.market_listings%rowtype;
  v_lock uuid;
  v_bw public.player_wallets%rowtype;
  v_sw public.player_wallets%rowtype;
  v_k text;
begin
  if v_seller is null then raise exception 'AUTH_REQUIRED'; end if;
  if public._nx_player_level_v1(v_seller) < 3 then raise exception 'LEVEL_REQUIRED_3'; end if;
  if p_offer_id is null or p_request_id is null then raise exception 'INVALID_REQUEST'; end if;

  select * into v_o from public.market_offers where id = p_offer_id for update;
  if not found or v_o.status <> 'pending' then raise exception 'OFFER_NOT_PENDING'; end if;

  select * into v_l from public.market_listings where id = v_o.listing_id for update;
  if not found or v_l.seller_id <> v_seller then raise exception 'NOT_LISTING_OWNER'; end if;
  if v_l.status <> 'active' then raise exception 'LISTING_NOT_ACTIVE'; end if;

  if not p_accept then
    update public.market_offers set status = 'rejected', responded_at = now() where id = v_o.id;
    perform public._push_notification_v1(v_o.buyer_id, 'market', 'رد پیشنهاد خرید', 'پیشنهاد شما برای «' || v_l.title || '» رد شد.', null, v_l.id::text);
    return jsonb_build_object('ok', true, 'accepted', false);
  end if;

  for v_lock in select x from unnest(array[v_o.buyer_id, v_seller]) as t(x) order by x loop
    perform 1 from public.player_wallets where user_id = v_lock for update;
  end loop;

  select * into v_bw from public.player_wallets where user_id = v_o.buyer_id;
  select * into v_sw from public.player_wallets where user_id = v_seller;
  if coalesce(v_bw.bank_account_balance, 0) < v_o.offer_price then
    raise exception 'BUYER_INSUFFICIENT_FUNDS';
  end if;

  if v_l.asset_type = 'vehicle' then
    update public.player_vehicles set owner_id = v_o.buyer_id, status = 'parked'
    where id = v_l.asset_id and owner_id = v_seller;
    if not found then raise exception 'ASSET_OWNERSHIP_CHANGED'; end if;
  elsif v_l.asset_type = 'property' then
    update public.residential_units set owner_id = v_o.buyer_id, for_sale = false, for_sale_price = null
    where id = v_l.asset_id and owner_id = v_seller;
    if not found then raise exception 'ASSET_OWNERSHIP_CHANGED'; end if;
  else
    raise exception 'INVALID_ASSET_TYPE';
  end if;

  update public.player_wallets set bank_account_balance = bank_account_balance - v_o.offer_price, updated_at = now()
  where user_id = v_o.buyer_id returning * into v_bw;
  update public.player_wallets set bank_account_balance = bank_account_balance + v_o.offer_price, updated_at = now()
  where user_id = v_seller returning * into v_sw;

  v_k := 'mobile:market_offer:' || p_request_id::text;
  if to_regclass('public.bank_transactions') is not null then
    insert into public.bank_transactions(user_id, transaction_type, amount, balance_after, idempotency_key, reference_id, metadata)
    values
      (v_o.buyer_id, 'market_buy', -v_o.offer_price, v_bw.bank_account_balance, v_k || ':b', v_l.id::text, jsonb_build_object('listing_id', v_l.id, 'title', v_l.title)),
      (v_seller, 'market_sell', v_o.offer_price, v_sw.bank_account_balance, v_k || ':s', v_l.id::text, jsonb_build_object('listing_id', v_l.id, 'title', v_l.title))
    on conflict do nothing;
  end if;

  update public.market_offers set status = 'accepted', responded_at = now() where id = v_o.id;
  update public.market_offers set status = 'rejected', responded_at = now() where listing_id = v_l.id and id <> v_o.id and status = 'pending';
  update public.market_listings set status = 'sold', buyer_id = v_o.buyer_id, sold_at = now(), updated_at = now() where id = v_l.id;

  perform public._push_notification_v1(v_o.buyer_id, 'market', 'قبول پیشنهاد خرید', 'پیشنهاد شما برای «' || v_l.title || '» پذیرفته شد و مالکیت منتقل گردید.', null, v_l.id::text);
  perform public._push_notification_v1(v_seller, 'market', 'فروش موفق آگهی', '«' || v_l.title || '» به مبلغ $' || to_char(v_o.offer_price, 'FM999,999,999,999') || ' فروخته شد.', null, v_l.id::text);

  return jsonb_build_object('ok', true, 'accepted', true, 'bank_account_balance', v_sw.bank_account_balance);
end;
$function$;
revoke all on function public.respond_market_offer_v1(uuid, boolean, uuid) from public, anon;
grant execute on function public.respond_market_offer_v1(uuid, boolean, uuid) to authenticated;

