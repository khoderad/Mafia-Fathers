-- Safe Vault & Jewelry Box System - Nexora City
-- Features:
--   1. Adds player_wallets.safe_balance (cash-only safe storage; NEVER funded from/to bank_account_balance).
--   2. Extends wallet_transactions type & amount sign constraints with safe_deposit, safe_withdrawal, jewelry_sale.
--   3. Adds hardened SECURITY DEFINER RPCs (idempotent via building_service_requests, row-locked with FOR UPDATE):
--      - safe_deposit_cash_v1(p_amount bigint, p_request_id uuid)
--      - safe_withdraw_cash_v1(p_amount bigint, p_request_id uuid)
--      - sell_safe_jewelry_v1(p_jewelry_id uuid, p_request_id uuid)
--      - transfer_safe_jewelry_v1(p_jewelry_id uuid, p_recipient_username text, p_request_id uuid)
--      - lookup_player_by_username_v1(p_username text)

-- 1. Safe cash balance column on player_wallets
alter table public.player_wallets
  add column if not exists safe_balance bigint not null default 0
  check (safe_balance >= 0);

-- 2. Extend wallet_transactions constraints preserving all existing types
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
    'mobile_purchase','jewelry_purchase','vehicle_purchase',
    'safe_deposit','safe_withdrawal','jewelry_sale'
  ]::text[])
);

alter table public.wallet_transactions drop constraint if exists wallet_transactions_amount_sign_check;
alter table public.wallet_transactions add constraint wallet_transactions_amount_sign_check check (
  (
    transaction_type = any (array[
      'opening_balance','residential_rent','property_sale','salary','career_salary',
      'business_income','passive_income','job_reward','job_task_reward','part_time_job_reward',
      'crime_reward','territory_reward','family_battle_reward','refund',
      'bank_loan_disbursement','car_dealer_sale','bank_withdrawal',
      'safe_withdrawal','jewelry_sale'
    ]::text[]) and amount > 0
  ) or (
    transaction_type = any (array[
      'property_purchase','business_purchase','fine','police_fine','construction','upgrade',
      'recruitment','training','territory_operation','family_operation','municipal_fee',
      'legal_award','bank_debt_settlement','bank_loan_repayment','bank_debt_payment',
      'car_dealer_stock_purchase','bank_deposit','education_fee','license_fee',
      'mobile_purchase','jewelry_purchase','vehicle_purchase',
      'safe_deposit'
    ]::text[]) and amount < 0
  ) or (transaction_type = 'adjustment' and amount <> 0)
);

-- 3. Lookup player by exact username (for jewelry transfer preview)
create or replace function public.lookup_player_by_username_v1(p_username text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_clean text := ltrim(trim(coalesce(p_username, '')), '@');
  v_profile record;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if v_clean = '' then return null; end if;

  select id, username, full_name
    into v_profile
  from public.profiles
  where lower(username) = lower(v_clean)
  limit 1;

  if not found then return null; end if;

  return jsonb_build_object(
    'id', v_profile.id,
    'username', v_profile.username,
    'full_name', coalesce(nullif(trim(v_profile.full_name), ''), v_profile.username),
    'is_self', (v_profile.id = v_user)
  );
end;
$function$;
revoke all on function public.lookup_player_by_username_v1(text) from public, anon;
grant execute on function public.lookup_player_by_username_v1(text) to authenticated;

-- 4. Deposit strictly from CASH wallet (balance) into safe_balance
create or replace function public.safe_deposit_cash_v1(p_amount bigint, p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  u uuid := auth.uid();
  w public.player_wallets%rowtype;
  r jsonb;
  k text;
  v_username text;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_request_id is null or p_amount is null or p_amount <= 0 then raise exception 'INVALID_AMOUNT'; end if;

  select * into w from public.player_wallets where user_id = u for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;

  select response into r
  from public.building_service_requests
  where user_id = u and operation = 'safe_deposit' and request_id = p_request_id;
  if r is not null then return r || jsonb_build_object('replayed', true); end if;

  -- Strictly check CASH wallet balance (never bank_account_balance)
  if w.balance < p_amount then raise exception 'NOT_ENOUGH_CASH'; end if;

  update public.player_wallets
  set balance = balance - p_amount,
      safe_balance = safe_balance + p_amount,
      updated_at = now()
  where user_id = u
  returning * into w;

  k := 'safe:deposit:' || p_request_id::text;
  insert into public.wallet_transactions(
    user_id, transaction_type, amount, balance_after, idempotency_key, reference_type, reference_id, metadata
  ) values (
    u,
    'safe_deposit',
    -p_amount,
    w.balance,
    k,
    'safe_deposit',
    p_request_id::text,
    jsonb_build_object('source', 'cash_wallet', 'safe_balance_after', w.safe_balance)
  );

  if to_regclass('public.game_logs') is not null then
    select username into v_username from public.profiles where id = u;
    insert into public.game_logs (actor_user_id, actor_name, event_type, summary, metadata)
    values (
      u,
      coalesce(v_username, 'PLAYER'),
      'safe_deposit',
      format('بازیکن %s مبلغ %s دلار نقد را به گاوصندوق منتقل کرد.', coalesce(v_username, 'PLAYER'), p_amount),
      jsonb_build_object('amount', p_amount, 'safe_balance_after', w.safe_balance, 'cash_balance_after', w.balance)
    );
  end if;

  r := jsonb_build_object(
    'success', true,
    'balance', w.balance,
    'safe_balance', w.safe_balance,
    'bank_account_balance', w.bank_account_balance
  );
  insert into public.building_service_requests values (u, 'safe_deposit', p_request_id, r, now());
  return r;
end;
$function$;
revoke all on function public.safe_deposit_cash_v1(bigint, uuid) from public, anon;
grant execute on function public.safe_deposit_cash_v1(bigint, uuid) to authenticated;

-- 5. Withdraw strictly from safe_balance into CASH wallet (balance)
create or replace function public.safe_withdraw_cash_v1(p_amount bigint, p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  u uuid := auth.uid();
  w public.player_wallets%rowtype;
  r jsonb;
  k text;
  v_username text;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_request_id is null or p_amount is null or p_amount <= 0 then raise exception 'INVALID_AMOUNT'; end if;

  select * into w from public.player_wallets where user_id = u for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;

  select response into r
  from public.building_service_requests
  where user_id = u and operation = 'safe_withdrawal' and request_id = p_request_id;
  if r is not null then return r || jsonb_build_object('replayed', true); end if;

  if w.safe_balance < p_amount then raise exception 'NOT_ENOUGH_SAFE_BALANCE'; end if;

  update public.player_wallets
  set balance = balance + p_amount,
      safe_balance = safe_balance - p_amount,
      updated_at = now()
  where user_id = u
  returning * into w;

  k := 'safe:withdrawal:' || p_request_id::text;
  insert into public.wallet_transactions(
    user_id, transaction_type, amount, balance_after, idempotency_key, reference_type, reference_id, metadata
  ) values (
    u,
    'safe_withdrawal',
    p_amount,
    w.balance,
    k,
    'safe_withdrawal',
    p_request_id::text,
    jsonb_build_object('destination', 'cash_wallet', 'safe_balance_after', w.safe_balance)
  );

  if to_regclass('public.game_logs') is not null then
    select username into v_username from public.profiles where id = u;
    insert into public.game_logs (actor_user_id, actor_name, event_type, summary, metadata)
    values (
      u,
      coalesce(v_username, 'PLAYER'),
      'safe_withdrawal',
      format('بازیکن %s مبلغ %s دلار از گاوصندوق به کیف پول نقد برداشت کرد.', coalesce(v_username, 'PLAYER'), p_amount),
      jsonb_build_object('amount', p_amount, 'safe_balance_after', w.safe_balance, 'cash_balance_after', w.balance)
    );
  end if;

  r := jsonb_build_object(
    'success', true,
    'balance', w.balance,
    'safe_balance', w.safe_balance,
    'bank_account_balance', w.bank_account_balance
  );
  insert into public.building_service_requests values (u, 'safe_withdrawal', p_request_id, r, now());
  return r;
end;
$function$;
revoke all on function public.safe_withdraw_cash_v1(bigint, uuid) from public, anon;
grant execute on function public.safe_withdraw_cash_v1(bigint, uuid) to authenticated;

-- 6. Sell a jewelry item from safe (deletes item and credits price to player wallet)
create or replace function public.sell_safe_jewelry_v1(p_jewelry_id uuid, p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  u uuid := auth.uid();
  w public.player_wallets%rowtype;
  v_item public.player_jewelry_items%rowtype;
  r jsonb;
  k text;
  v_username text;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_request_id is null or p_jewelry_id is null then raise exception 'INVALID_REQUEST'; end if;

  -- Lock wallet first and check idempotency before locking/reading item
  select * into w from public.player_wallets where user_id = u for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;

  select response into r
  from public.building_service_requests
  where user_id = u and operation = 'jewelry_sell' and request_id = p_request_id;
  if r is not null then return r || jsonb_build_object('replayed', true); end if;

  select * into v_item from public.player_jewelry_items where id = p_jewelry_id for update;
  if not found or v_item.user_id <> u then raise exception 'JEWELRY_NOT_FOUND'; end if;

  delete from public.player_jewelry_items where id = p_jewelry_id and user_id = u;

  update public.player_wallets
  set balance = balance + v_item.price,
      updated_at = now()
  where user_id = u
  returning * into w;

  k := 'safe:jewelry_sell:' || p_request_id::text;
  insert into public.wallet_transactions(
    user_id, transaction_type, amount, balance_after, idempotency_key, reference_type, reference_id, metadata
  ) values (
    u,
    'jewelry_sale',
    v_item.price,
    w.balance,
    k,
    'jewelry_sale',
    p_jewelry_id::text,
    jsonb_build_object('item_key', v_item.item_key, 'item_name', v_item.item_name)
  );

  if to_regclass('public.game_logs') is not null then
    select username into v_username from public.profiles where id = u;
    insert into public.game_logs (actor_user_id, actor_name, event_type, summary, metadata)
    values (
      u,
      coalesce(v_username, 'PLAYER'),
      'jewelry_sale',
      format('بازیکن %s جواهر «%s» را به مبلغ %s دلار فروخت.', coalesce(v_username, 'PLAYER'), v_item.item_name, v_item.price),
      jsonb_build_object('jewelry_id', p_jewelry_id, 'item_key', v_item.item_key, 'item_name', v_item.item_name, 'price', v_item.price)
    );
  end if;

  r := jsonb_build_object(
    'success', true,
    'sold_item_id', p_jewelry_id,
    'item_name', v_item.item_name,
    'amount', v_item.price,
    'balance', w.balance,
    'safe_balance', w.safe_balance
  );
  insert into public.building_service_requests values (u, 'jewelry_sell', p_request_id, r, now());
  return r;
end;
$function$;
revoke all on function public.sell_safe_jewelry_v1(uuid, uuid) from public, anon;
grant execute on function public.sell_safe_jewelry_v1(uuid, uuid) to authenticated;

-- 7. Transfer a jewelry item from safe to another player by username
create or replace function public.transfer_safe_jewelry_v1(
  p_jewelry_id uuid,
  p_recipient_username text,
  p_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  u uuid := auth.uid();
  v_clean_username text := ltrim(trim(coalesce(p_recipient_username, '')), '@');
  v_recipient record;
  v_item public.player_jewelry_items%rowtype;
  r jsonb;
  v_sender_name text;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_request_id is null or p_jewelry_id is null then raise exception 'INVALID_REQUEST'; end if;
  if v_clean_username = '' then raise exception 'INVALID_USERNAME'; end if;

  -- Check idempotency first (after replay, item belongs to recipient)
  select response into r
  from public.building_service_requests
  where user_id = u and operation = 'jewelry_transfer' and request_id = p_request_id;
  if r is not null then return r || jsonb_build_object('replayed', true); end if;

  select id, username, full_name
    into v_recipient
  from public.profiles
  where lower(username) = lower(v_clean_username)
  limit 1;

  if not found then raise exception 'RECIPIENT_NOT_FOUND'; end if;
  if v_recipient.id = u then raise exception 'CANNOT_TRANSFER_TO_SELF'; end if;

  select * into v_item from public.player_jewelry_items where id = p_jewelry_id for update;
  if not found or v_item.user_id <> u then raise exception 'JEWELRY_NOT_FOUND'; end if;

  update public.player_jewelry_items
  set user_id = v_recipient.id
  where id = p_jewelry_id and user_id = u;

  if to_regclass('public.game_logs') is not null then
    select username into v_sender_name from public.profiles where id = u;
    insert into public.game_logs (actor_user_id, actor_name, event_type, summary, metadata)
    values (
      u,
      coalesce(v_sender_name, 'PLAYER'),
      'jewelry_transfer',
      format('بازیکن %s جواهر «%s» را به %s منتقل کرد.', coalesce(v_sender_name, 'PLAYER'), v_item.item_name, v_recipient.username),
      jsonb_build_object('jewelry_id', p_jewelry_id, 'item_name', v_item.item_name, 'recipient_id', v_recipient.id, 'recipient_username', v_recipient.username)
    );
  end if;

  r := jsonb_build_object(
    'success', true,
    'transferred_item_id', p_jewelry_id,
    'item_name', v_item.item_name,
    'recipient_id', v_recipient.id,
    'recipient_username', v_recipient.username,
    'recipient_full_name', coalesce(nullif(trim(v_recipient.full_name), ''), v_recipient.username)
  );
  insert into public.building_service_requests values (u, 'jewelry_transfer', p_request_id, r, now());
  return r;
end;
$function$;
revoke all on function public.transfer_safe_jewelry_v1(uuid, text, uuid) from public, anon;
grant execute on function public.transfer_safe_jewelry_v1(uuid, text, uuid) to authenticated;
