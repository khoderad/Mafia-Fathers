-- Compatibility correction for Nexora Mobile OS v1 against the live residential_units schema.
-- residential_units uses for_sale_price (not a for_sale boolean).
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
    update public.residential_units set owner_id = v_buyer, for_sale_price = null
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
    update public.residential_units set owner_id = v_o.buyer_id, for_sale_price = null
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