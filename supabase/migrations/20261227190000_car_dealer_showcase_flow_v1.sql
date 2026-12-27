-- Nexora City: Car dealership owner stock -> public showroom -> player parking.
-- Reuses business_products, player_store_jobs, shop_inventory, player_wallets,
-- wallet_transactions, player_vehicles and building_service_requests.

alter table public.shop_inventory
  add column if not exists metadata jsonb not null default '{}'::jsonb;

-- Keep central product stock purchases server-priced; persist a metadata snapshot per dealership stock line.
create or replace function public.purchase_business_product_v1(
  p_store_id uuid, p_product_id uuid, p_qty integer, p_request_id uuid
) returns jsonb
language plpgsql security definer set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_store public.player_store_jobs%rowtype;
  v_cat text;
  v_prod public.business_products%rowtype;
  v_wallet public.player_wallets%rowtype;
  v_existing public.business_product_purchases%rowtype;
  v_total bigint;
  v_new_bal bigint;
  v_has_license boolean := false;
  v_inv_key text;
  v_inv_id uuid;
  v_purch_id uuid;
  v_tx_type text;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_store_id is null or p_product_id is null or p_request_id is null then raise exception 'INVALID_REQUEST'; end if;
  if p_qty is null or p_qty < 1 or p_qty > 50 then raise exception 'INVALID_QTY'; end if;

  select * into v_existing from public.business_product_purchases
  where buyer_id = v_user and request_id = p_request_id;
  if found then
    return jsonb_build_object('success', true, 'replayed', true, 'purchase_id', v_existing.id,
      'total_cost', v_existing.total_cost, 'unit_price', v_existing.unit_purchase_price, 'qty', v_existing.quantity);
  end if;

  select * into v_store from public.player_store_jobs where id = p_store_id for share;
  if not found or v_store.user_id <> v_user then raise exception 'BUSINESS_ACCESS_DENIED'; end if;
  if v_store.status <> 'active' then raise exception 'BUSINESS_NOT_ACTIVE'; end if;
  v_cat := public._store_to_product_category_v1(v_store.store_type, v_store.category);
  if v_cat is null then raise exception 'UNSUPPORTED_CATEGORY'; end if;

  select * into v_prod from public.business_products where id = p_product_id for share;
  if not found or v_prod.is_deleted = true or v_prod.is_active = false then raise exception 'PRODUCT_NOT_AVAILABLE'; end if;
  if v_prod.category <> v_cat then raise exception 'PRODUCT_CATEGORY_MISMATCH'; end if;

  if v_store.store_type = 'car_dealer' then
    select exists (
      select 1 from public.player_certificates c
      where c.user_id = v_user and c.is_valid = true
        and (lower(coalesce(c.certificate_name, '')) like '%driv%'
          or coalesce(c.certificate_name, '') like '%رانندگی%'
          or coalesce(c.certificate_name, '') like '%گواهینامه%')
    ) into v_has_license;
    if not v_has_license then raise exception 'DRIVING_LICENSE_REQUIRED'; end if;
  end if;

  v_total := v_prod.purchase_price * p_qty;
  select * into v_wallet from public.player_wallets where user_id = v_user for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;
  if coalesce(v_wallet.balance, 0) < v_total then raise exception 'NOT_ENOUGH_CASH'; end if;
  v_new_bal := v_wallet.balance - v_total;
  update public.player_wallets set balance = v_new_bal, updated_at = now() where user_id = v_user;

  insert into public.business_product_purchases (
    request_id, buyer_id, store_id, product_id, category, product_name_snapshot,
    product_image_snapshot, unit_purchase_price, quantity, total_cost
  ) values (
    p_request_id, v_user, v_store.id, v_prod.id, v_cat, v_prod.name,
    v_prod.image_url, v_prod.purchase_price, p_qty, v_total
  ) returning id into v_purch_id;

  v_inv_key := 'prod:' || v_prod.id::text || ':p' || v_prod.purchase_price::text;
  insert into public.shop_inventory (
    owner_id, shop_type, shop_ref, product_id, item_key, item_name, category,
    image_url, purchase_price, sale_price, stock_qty, metadata
  ) values (
    v_user, v_store.store_type, v_store.id::text, v_prod.id, v_inv_key, v_prod.name,
    v_cat, v_prod.image_url, v_prod.purchase_price, v_prod.purchase_price, p_qty,
    coalesce(v_prod.metadata, '{}'::jsonb)
  )
  on conflict (owner_id, shop_type, shop_ref, item_key) do update
    set stock_qty = public.shop_inventory.stock_qty + excluded.stock_qty,
        image_url = excluded.image_url,
        updated_at = now()
  returning id into v_inv_id;

  v_tx_type := case when v_store.store_type = 'car_dealer' then 'car_dealer_stock_purchase' else 'business_purchase' end;
  insert into public.wallet_transactions (
    user_id, transaction_type, amount, balance_after, idempotency_key, reference_type, reference_id, metadata
  ) values (
    v_user, v_tx_type, -v_total, v_new_bal, 'biz_prod:' || p_request_id::text,
    v_store.store_type, v_prod.id::text,
    jsonb_build_object('store_id', v_store.id, 'product_id', v_prod.id, 'product_name', v_prod.name,
      'category', v_cat, 'unit_purchase_price', v_prod.purchase_price, 'qty', p_qty, 'purchase_id', v_purch_id)
  );

  return jsonb_build_object('success', true, 'purchase_id', v_purch_id, 'inventory_id', v_inv_id,
    'unit_price', v_prod.purchase_price, 'qty', p_qty, 'total_cost', v_total, 'balance', v_new_bal,
    'product_name', v_prod.name);
end;
$function$;
revoke all on function public.purchase_business_product_v1(uuid, uuid, integer, uuid) from public, anon;
grant execute on function public.purchase_business_product_v1(uuid, uuid, integer, uuid) to authenticated;

-- Public shop directory exposes only the boolean ownership flag needed by the storefront UI.
create or replace function public.get_public_shop_directory_v1()
returns jsonb language sql security definer set search_path = ''
as $function$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', s.id, 'store_type', s.store_type, 'store_name', s.store_name,
    'category', s.category, 'owner_name', coalesce(p.username, 'PLAYER'),
    'is_mine', (s.user_id = auth.uid())
  ) order by s.created_at desc), '[]'::jsonb)
  from public.player_store_jobs s
  left join public.profiles p on p.id = s.user_id
  where s.status = 'active';
$function$;
revoke all on function public.get_public_shop_directory_v1() from public, anon;
grant execute on function public.get_public_shop_directory_v1() to authenticated;

create or replace function public.list_car_dealer_showcase_v1(p_store_id uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare
  v_store public.player_store_jobs%rowtype;
  v_items jsonb;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_store_id is null then raise exception 'STORE_NOT_FOUND'; end if;
  select * into v_store from public.player_store_jobs
  where id = p_store_id and store_type = 'car_dealer' and status = 'active';
  if not found then raise exception 'STORE_NOT_FOUND'; end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', i.id, 'product_id', i.product_id, 'name', i.item_name,
    'image_url', i.image_url, 'purchase_price', i.purchase_price,
    'sale_price', i.sale_price, 'stock_qty', i.stock_qty,
    'metadata', coalesce(i.metadata, '{}'::jsonb)
  ) order by i.created_at desc), '[]'::jsonb)
  into v_items
  from public.shop_inventory i
  where i.owner_id = v_store.user_id and i.shop_type = 'car_dealer'
    and i.shop_ref = v_store.id::text and i.stock_qty > 0;
  return coalesce(v_items, '[]'::jsonb);
end;
$function$;
revoke all on function public.list_car_dealer_showcase_v1(uuid) from public, anon;
grant execute on function public.list_car_dealer_showcase_v1(uuid) to authenticated;

create table if not exists public.car_dealer_sales (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null,
  store_id uuid not null references public.player_store_jobs(id) on delete restrict,
  inventory_id uuid not null references public.shop_inventory(id) on delete restrict,
  product_id uuid references public.business_products(id) on delete set null,
  seller_id uuid not null references auth.users(id) on delete restrict,
  buyer_id uuid not null references auth.users(id) on delete restrict,
  vehicle_id uuid not null references public.player_vehicles(id) on delete restrict,
  make_model_snapshot text not null,
  image_url_snapshot text,
  wholesale_price bigint not null check (wholesale_price > 0),
  sale_price bigint not null check (sale_price >= wholesale_price),
  created_at timestamptz not null default now(),
  unique (buyer_id, request_id)
);
create index if not exists car_dealer_sales_seller_idx on public.car_dealer_sales (seller_id, created_at desc);
create index if not exists car_dealer_sales_buyer_idx on public.car_dealer_sales (buyer_id, created_at desc);
alter table public.car_dealer_sales enable row level security;
revoke all on public.car_dealer_sales from public, anon, authenticated;
grant select on public.car_dealer_sales to authenticated;
drop policy if exists car_dealer_sales_participant_read on public.car_dealer_sales;
create policy car_dealer_sales_participant_read on public.car_dealer_sales
  for select to authenticated
  using (buyer_id = (select auth.uid()) or seller_id = (select auth.uid()) or public.is_city_admin());

-- Atomic retail checkout: the buyer pays, the dealership owner is credited,
-- one unit is removed from stock and a parked vehicle is created for the buyer.
create or replace function public.buy_car_dealer_showcase_v1(
  p_store_id uuid, p_inventory_id uuid, p_request_id uuid
) returns jsonb
language plpgsql security definer set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_store public.player_store_jobs%rowtype;
  v_item public.shop_inventory%rowtype;
  v_existing jsonb;
  v_lock uuid;
  v_buyer_balance bigint;
  v_seller_balance bigint;
  v_buyer_new_balance bigint;
  v_seller_new_balance bigint;
  v_has_license boolean := false;
  v_plate text;
  v_make_model text;
  v_vehicle_id uuid;
  v_response jsonb;
  v_ledger_key text;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_store_id is null or p_inventory_id is null or p_request_id is null then raise exception 'INVALID_REQUEST'; end if;

  select response into v_existing from public.building_service_requests
  where user_id = v_user and operation = 'showcase_car_buy' and request_id = p_request_id;
  if found then return v_existing || jsonb_build_object('replayed', true); end if;

  select * into v_store from public.player_store_jobs
  where id = p_store_id and store_type = 'car_dealer' and status = 'active'
  for share;
  if not found then raise exception 'STORE_NOT_FOUND'; end if;
  if v_store.user_id = v_user then raise exception 'CANNOT_BUY_OWN_CAR'; end if;

  select exists (
    select 1 from public.player_certificates c
    where c.user_id = v_user and c.is_valid = true
      and (lower(coalesce(c.certificate_name, '')) like '%driv%'
        or coalesce(c.certificate_name, '') like '%رانندگی%'
        or coalesce(c.certificate_name, '') like '%گواهینامه%')
  ) into v_has_license;
  if not v_has_license then raise exception 'DRIVING_LICENSE_REQUIRED'; end if;

  -- Lock wallets before stock rows (same order as wholesale stocking) to avoid owner/buyer deadlocks.
  for v_lock in
    select uid from unnest(array[v_user, v_store.user_id]) as wallets(uid) order by uid
  loop
    perform 1 from public.player_wallets where user_id = v_lock for update;
  end loop;

  select balance into v_buyer_balance from public.player_wallets where user_id = v_user;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;
  select balance into v_seller_balance from public.player_wallets where user_id = v_store.user_id;
  if not found then raise exception 'SELLER_WALLET_NOT_FOUND'; end if;

  select * into v_item from public.shop_inventory
  where id = p_inventory_id and owner_id = v_store.user_id
    and shop_type = 'car_dealer' and shop_ref = v_store.id::text and stock_qty > 0
  for update;
  if not found then raise exception 'SHOWCASE_ITEM_NOT_FOUND'; end if;

  -- Recheck after both locks so retries cannot double-charge or double-sell.
  select response into v_existing from public.building_service_requests
  where user_id = v_user and operation = 'showcase_car_buy' and request_id = p_request_id;
  if found then return v_existing || jsonb_build_object('replayed', true); end if;
  if v_buyer_balance < v_item.sale_price then raise exception 'NOT_ENOUGH_CASH'; end if;

  v_buyer_new_balance := v_buyer_balance - v_item.sale_price;
  v_seller_new_balance := v_seller_balance + v_item.sale_price;
  update public.player_wallets set balance = v_buyer_new_balance, updated_at = now() where user_id = v_user;
  update public.player_wallets set balance = v_seller_new_balance, updated_at = now() where user_id = v_store.user_id;

  update public.shop_inventory set stock_qty = stock_qty - 1, updated_at = now()
  where id = v_item.id and stock_qty > 0;
  if not found then raise exception 'SHOWCASE_ITEM_NOT_FOUND'; end if;

  v_make_model := trim(concat_ws(' ',
    nullif(trim(coalesce(v_item.metadata->>'brand', '')), ''),
    nullif(trim(coalesce(v_item.metadata->>'model', '')), '')
  ));
  if v_make_model = '' then v_make_model := v_item.item_name; end if;

  loop
    v_plate := 'NX-' || lpad(floor(random() * 900000 + 100000)::text, 6, '0');
    exit when not exists (select 1 from public.player_vehicles pv where pv.plate = v_plate);
  end loop;

  insert into public.player_vehicles (owner_id, make_model, plate, base_price, condition_percent, status)
  values (v_user, v_make_model, v_plate, v_item.sale_price, 100, 'parked')
  returning id into v_vehicle_id;

  insert into public.car_dealer_sales (
    request_id, store_id, inventory_id, product_id, seller_id, buyer_id,
    vehicle_id, make_model_snapshot, image_url_snapshot, wholesale_price, sale_price
  ) values (
    p_request_id, v_store.id, v_item.id, v_item.product_id, v_store.user_id, v_user,
    v_vehicle_id, v_make_model, v_item.image_url, v_item.purchase_price, v_item.sale_price
  );

  v_ledger_key := 'showcase:car_buy:' || p_request_id::text;
  insert into public.wallet_transactions (
    user_id, transaction_type, amount, balance_after, idempotency_key, reference_type, reference_id, metadata
  ) values (
    v_user, 'vehicle_purchase', -v_item.sale_price, v_buyer_new_balance, v_ledger_key,
    'car_dealer_showcase', v_item.id::text,
    jsonb_build_object('store_id', v_store.id, 'seller_id', v_store.user_id,
      'inventory_id', v_item.id, 'vehicle_id', v_vehicle_id, 'make_model', v_make_model,
      'plate', v_plate, 'sale_price', v_item.sale_price, 'wholesale_price', v_item.purchase_price)
  );

  v_response := jsonb_build_object(
    'success', true, 'vehicle_id', v_vehicle_id, 'plate', v_plate,
    'make_model', v_make_model, 'price', v_item.sale_price,
    'balance', v_buyer_new_balance, 'seller_balance', v_seller_new_balance,
    'store_id', v_store.id, 'inventory_id', v_item.id
  );
  insert into public.building_service_requests (user_id, operation, request_id, response)
  values (v_user, 'showcase_car_buy', p_request_id, v_response);
  return v_response;
end;
$function$;
revoke all on function public.buy_car_dealer_showcase_v1(uuid, uuid, uuid) from public, anon;
grant execute on function public.buy_car_dealer_showcase_v1(uuid, uuid, uuid) to authenticated;
