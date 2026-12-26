-- ============================================================================
-- Nexora City: Admin Central Product Management System v1
-- Reuses existing tables/functions:
--   - public.admin_members / public.is_nexora_super_admin() / public.has_admin_permission()
--   - public.admin_audit_logs (immutable admin log)
--   - public.player_store_jobs (ownership & category eligibility)
--   - public.shop_inventory (per-business inventory, extended non-destructively)
--   - public.player_wallets / public.wallet_transactions (atomic payment & ledger)
--   - public.player_certificates (driving license check for car dealership)
-- Zero parallel inventory tables or client-trusted prices.
-- ============================================================================

-- 1. Central product catalog (extensible categories; current UI displays 4 supported ones)
create table if not exists public.business_products (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in (
    'mobile', 'jewelry', 'car_dealer', 'gun_shop',
    'fashion', 'auto_parts', 'grocery', 'pharmacy', 'home_appliance'
  )),
  product_key text not null check (char_length(trim(product_key)) between 2 and 80),
  name text not null check (char_length(trim(name)) between 2 and 80),
  image_url text not null check (char_length(trim(image_url)) > 0),
  purchase_price bigint not null check (purchase_price > 0),
  metadata jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  is_deleted boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index if not exists business_products_cat_key_uidx
  on public.business_products (category, product_key);
create index if not exists business_products_cat_active_idx
  on public.business_products (category, is_active, is_deleted, created_at desc);

alter table public.business_products enable row level security;
revoke all on public.business_products from public, anon, authenticated;
grant select on public.business_products to authenticated;

-- Admin permission helper for central catalog management
create or replace function public._is_product_admin_v1()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select
    public.is_nexora_super_admin()
    or public.has_admin_permission('jobs')
    or public.has_admin_permission('settings')
    or public.has_admin_permission('economy');
$function$;
revoke all on function public._is_product_admin_v1() from public, anon, authenticated;
grant execute on function public._is_product_admin_v1() to authenticated;

drop policy if exists business_products_read_policy on public.business_products;
create policy business_products_read_policy on public.business_products
  for select to authenticated
  using (
    (is_active = true and is_deleted = false)
    or public._is_product_admin_v1()
  );

-- 2. Immutable business product purchase history (preserves historical purchase price forever)
create table if not exists public.business_product_purchases (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null,
  buyer_id uuid not null references auth.users(id) on delete cascade,
  store_id uuid not null references public.player_store_jobs(id) on delete restrict,
  product_id uuid not null references public.business_products(id) on delete restrict,
  category text not null,
  product_name_snapshot text not null,
  product_image_snapshot text,
  unit_purchase_price bigint not null check (unit_purchase_price > 0),
  quantity integer not null check (quantity between 1 and 50),
  total_cost bigint not null check (total_cost = unit_purchase_price * quantity),
  created_at timestamptz not null default now(),
  unique (buyer_id, request_id)
);

create index if not exists business_product_purchases_buyer_idx
  on public.business_product_purchases (buyer_id, created_at desc);
create index if not exists business_product_purchases_product_idx
  on public.business_product_purchases (product_id);
create index if not exists business_product_purchases_store_idx
  on public.business_product_purchases (store_id, created_at desc);

alter table public.business_product_purchases enable row level security;
revoke all on public.business_product_purchases from public, anon, authenticated;
grant select on public.business_product_purchases to authenticated;

drop policy if exists business_product_purchases_read_policy on public.business_product_purchases;
create policy business_product_purchases_read_policy on public.business_product_purchases
  for select to authenticated
  using (buyer_id = (select auth.uid()) or public._is_product_admin_v1());

-- 3. Non-destructive extension to existing public.shop_inventory
alter table public.shop_inventory
  add column if not exists product_id uuid references public.business_products(id) on delete set null;

create index if not exists shop_inventory_product_id_idx
  on public.shop_inventory (product_id)
  where product_id is not null;

-- 4. Supabase Storage bucket for product images (public read, admin-only write)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists product_images_public_read on storage.objects;
create policy product_images_public_read on storage.objects
  for select to public
  using (bucket_id = 'product-images');

drop policy if exists product_images_admin_insert on storage.objects;
create policy product_images_admin_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images' and public._is_product_admin_v1());

drop policy if exists product_images_admin_update on storage.objects;
create policy product_images_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'product-images' and public._is_product_admin_v1());

drop policy if exists product_images_admin_delete on storage.objects;
create policy product_images_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-images' and public._is_product_admin_v1());

-- 5. Helper: map player_store_jobs row -> central product category
create or replace function public._store_to_product_category_v1(p_store_type text, p_category text)
returns text
language sql
immutable
as $function$
  select case
    when p_store_type = 'car_dealer' then 'car_dealer'
    when p_store_type = 'gun_shop' then 'gun_shop'
    when p_store_type = 'regular_store' then nullif(trim(coalesce(p_category, '')), '')
    else null
  end;
$function$;
revoke all on function public._store_to_product_category_v1(text, text) from public, anon, authenticated;

-- 6. Admin RPC: List products + per-category counts + historical dependency flag
create or replace function public.admin_list_products_v1(
  p_category text default null,
  p_include_inactive boolean default true
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_cat text := nullif(trim(coalesce(p_category, '')), '');
  v_counts jsonb := '{}'::jsonb;
  v_items jsonb := '[]'::jsonb;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  if not public._is_product_admin_v1() then raise exception 'ADMIN_ACCESS_DENIED'; end if;

  select coalesce(jsonb_object_agg(cat, cnt), '{}'::jsonb)
  into v_counts
  from (
    select category as cat, count(*)::int as cnt
    from public.business_products
    where is_deleted = false
    group by category
  ) s;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', p.id,
    'category', p.category,
    'product_key', p.product_key,
    'name', p.name,
    'image_url', p.image_url,
    'purchase_price', p.purchase_price,
    'metadata', p.metadata,
    'is_active', p.is_active,
    'created_at', p.created_at,
    'updated_at', p.updated_at,
    'has_history', (
      exists (select 1 from public.business_product_purchases bp where bp.product_id = p.id)
      or exists (select 1 from public.shop_inventory si where si.product_id = p.id)
    )
  ) order by p.is_active desc, p.created_at desc), '[]'::jsonb)
  into v_items
  from public.business_products p
  where p.is_deleted = false
    and (v_cat is null or p.category = v_cat)
    and (coalesce(p_include_inactive, true) or p.is_active = true);

  return jsonb_build_object(
    'counts', v_counts,
    'products', v_items
  );
end;
$function$;
revoke all on function public.admin_list_products_v1(text, boolean) from public, anon;
grant execute on function public.admin_list_products_v1(text, boolean) to authenticated;

-- 7. Admin RPC: Create central product
create or replace function public.admin_create_product_v1(
  p_category text,
  p_name text,
  p_image_url text,
  p_purchase_price bigint,
  p_is_active boolean default true,
  p_metadata jsonb default '{}'::jsonb
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_admin uuid := auth.uid();
  v_email text;
  v_role text;
  v_cat text := lower(trim(coalesce(p_category, '')));
  v_name text := trim(coalesce(p_name, ''));
  v_img text := trim(coalesce(p_image_url, ''));
  v_key text;
  v_row public.business_products%rowtype;
begin
  if v_admin is null then raise exception 'AUTH_REQUIRED'; end if;
  if not public._is_product_admin_v1() then raise exception 'ADMIN_ACCESS_DENIED'; end if;
  if v_cat not in ('mobile', 'jewelry', 'car_dealer', 'gun_shop') then raise exception 'UNSUPPORTED_CATEGORY'; end if;
  if char_length(v_name) < 2 or char_length(v_name) > 80 then raise exception 'INVALID_PRODUCT_NAME'; end if;
  if v_img = '' then raise exception 'IMAGE_REQUIRED'; end if;
  if p_purchase_price is null or p_purchase_price <= 0 then raise exception 'INVALID_PRICE'; end if;

  v_key := v_cat || '_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);

  insert into public.business_products (
    category, product_key, name, image_url, purchase_price, metadata, is_active, created_by, updated_by
  ) values (
    v_cat, v_key, v_name, v_img, p_purchase_price, coalesce(p_metadata, '{}'::jsonb), coalesce(p_is_active, true), v_admin, v_admin
  ) returning * into v_row;

  select u.email, m.role into v_email, v_role
  from public.admin_members m
  left join auth.users u on u.id = m.user_id
  where m.user_id = v_admin
  limit 1;
  if to_regclass('public.admin_audit_logs') is not null then
    insert into public.admin_audit_logs (admin_user_id, admin_email, admin_role, action, target_type, target_id, reason, new_value)
    values (
      v_admin, v_email, v_role, 'product_create', 'business_product', v_row.id::text,
      'ایجاد محصول جدید: ' || v_name,
      jsonb_build_object('category', v_cat, 'name', v_name, 'purchase_price', p_purchase_price, 'is_active', v_row.is_active)
    );
  end if;

  return to_jsonb(v_row);
end;
$function$;
revoke all on function public.admin_create_product_v1(text, text, text, bigint, boolean, jsonb) from public, anon;
grant execute on function public.admin_create_product_v1(text, text, text, bigint, boolean, jsonb) to authenticated;

-- 8. Admin RPC: Update central product (NEVER modifies historical purchases or existing inventory costs!)
create or replace function public.admin_update_product_v1(
  p_product_id uuid,
  p_name text,
  p_image_url text,
  p_purchase_price bigint,
  p_is_active boolean,
  p_metadata jsonb default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_admin uuid := auth.uid();
  v_email text;
  v_role text;
  v_prev public.business_products%rowtype;
  v_next public.business_products%rowtype;
  v_name text := trim(coalesce(p_name, ''));
  v_img text := trim(coalesce(p_image_url, ''));
begin
  if v_admin is null then raise exception 'AUTH_REQUIRED'; end if;
  if not public._is_product_admin_v1() then raise exception 'ADMIN_ACCESS_DENIED'; end if;
  if p_product_id is null then raise exception 'PRODUCT_NOT_FOUND'; end if;
  if char_length(v_name) < 2 or char_length(v_name) > 80 then raise exception 'INVALID_PRODUCT_NAME'; end if;
  if v_img = '' then raise exception 'IMAGE_REQUIRED'; end if;
  if p_purchase_price is null or p_purchase_price <= 0 then raise exception 'INVALID_PRICE'; end if;

  select * into v_prev from public.business_products where id = p_product_id and is_deleted = false for update;
  if not found then raise exception 'PRODUCT_NOT_FOUND'; end if;

  update public.business_products
  set name = v_name,
      image_url = v_img,
      purchase_price = p_purchase_price,
      is_active = coalesce(p_is_active, v_prev.is_active),
      metadata = coalesce(p_metadata, v_prev.metadata),
      updated_by = v_admin,
      updated_at = now()
  where id = p_product_id
  returning * into v_next;

  select u.email, m.role into v_email, v_role
  from public.admin_members m
  left join auth.users u on u.id = m.user_id
  where m.user_id = v_admin
  limit 1;
  if to_regclass('public.admin_audit_logs') is not null then
    insert into public.admin_audit_logs (admin_user_id, admin_email, admin_role, action, target_type, target_id, reason, previous_value, new_value)
    values (
      v_admin, v_email, v_role, 'product_update', 'business_product', v_next.id::text,
      'ویرایش محصول: ' || v_name,
      jsonb_build_object('name', v_prev.name, 'purchase_price', v_prev.purchase_price, 'is_active', v_prev.is_active, 'image_url', v_prev.image_url),
      jsonb_build_object('name', v_next.name, 'purchase_price', v_next.purchase_price, 'is_active', v_next.is_active, 'image_url', v_next.image_url)
    );
  end if;

  return to_jsonb(v_next);
end;
$function$;
revoke all on function public.admin_update_product_v1(uuid, text, text, bigint, boolean, jsonb) from public, anon;
grant execute on function public.admin_update_product_v1(uuid, text, text, bigint, boolean, jsonb) to authenticated;

-- 9. Admin RPC: Safe delete (soft-deletes if referenced by historical purchases or inventory!)
create or replace function public.admin_delete_product_v1(p_product_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_admin uuid := auth.uid();
  v_email text;
  v_role text;
  v_prev public.business_products%rowtype;
  v_has_deps boolean := false;
  v_mode text := 'deleted';
begin
  if v_admin is null then raise exception 'AUTH_REQUIRED'; end if;
  if not public._is_product_admin_v1() then raise exception 'ADMIN_ACCESS_DENIED'; end if;

  select * into v_prev from public.business_products where id = p_product_id and is_deleted = false for update;
  if not found then raise exception 'PRODUCT_NOT_FOUND'; end if;

  v_has_deps := (
    exists (select 1 from public.business_product_purchases where product_id = p_product_id)
    or exists (select 1 from public.shop_inventory where product_id = p_product_id)
  );

  if v_has_deps then
    update public.business_products
    set is_deleted = true, is_active = false, deleted_at = now(), updated_by = v_admin, updated_at = now()
    where id = p_product_id;
    v_mode := 'soft_deleted';
  else
    delete from public.business_products where id = p_product_id;
    v_mode := 'deleted';
  end if;

  select u.email, m.role into v_email, v_role
  from public.admin_members m
  left join auth.users u on u.id = m.user_id
  where m.user_id = v_admin
  limit 1;
  if to_regclass('public.admin_audit_logs') is not null then
    insert into public.admin_audit_logs (admin_user_id, admin_email, admin_role, action, target_type, target_id, reason, previous_value)
    values (
      v_admin, v_email, v_role, 'product_' || v_mode, 'business_product', p_product_id::text,
      'حذف محصول: ' || v_prev.name,
      jsonb_build_object('name', v_prev.name, 'category', v_prev.category, 'purchase_price', v_prev.purchase_price, 'mode', v_mode)
    );
  end if;

  return jsonb_build_object('ok', true, 'mode', v_mode, 'id', p_product_id);
end;
$function$;
revoke all on function public.admin_delete_product_v1(uuid) from public, anon;
grant execute on function public.admin_delete_product_v1(uuid) to authenticated;

-- 10. Player RPC: Fetch active central catalog strictly for an owned eligible business
create or replace function public.list_business_purchase_catalog_v1(p_store_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_store public.player_store_jobs%rowtype;
  v_cat text;
  v_items jsonb := '[]'::jsonb;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_store_id is null then raise exception 'BUSINESS_NOT_FOUND'; end if;

  select * into v_store from public.player_store_jobs where id = p_store_id;
  if not found or v_store.user_id <> v_user then raise exception 'BUSINESS_ACCESS_DENIED'; end if;
  if v_store.status <> 'active' then raise exception 'BUSINESS_NOT_ACTIVE'; end if;

  v_cat := public._store_to_product_category_v1(v_store.store_type, v_store.category);
  if v_cat is null then return '[]'::jsonb; end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', p.id,
    'key', p.product_key,
    'category', p.category,
    'name', p.name,
    'image_url', p.image_url,
    'price', p.purchase_price,
    'metadata', p.metadata
  ) order by p.created_at desc), '[]'::jsonb)
  into v_items
  from public.business_products p
  where p.category = v_cat
    and p.is_active = true
    and p.is_deleted = false;

  return v_items;
end;
$function$;
revoke all on function public.list_business_purchase_catalog_v1(uuid) from public, anon;
grant execute on function public.list_business_purchase_catalog_v1(uuid) to authenticated;

-- 11. Player RPC: Atomic, server-priced, idempotent business stock purchase
--     Preserves historical purchase prices on existing inventory by keying restocks with unit price!
create or replace function public.purchase_business_product_v1(
  p_store_id uuid,
  p_product_id uuid,
  p_qty integer,
  p_request_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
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

  -- Idempotency check
  select * into v_existing
  from public.business_product_purchases
  where buyer_id = v_user and request_id = p_request_id;
  if found then
    return jsonb_build_object(
      'success', true,
      'replayed', true,
      'purchase_id', v_existing.id,
      'total_cost', v_existing.total_cost,
      'unit_price', v_existing.unit_purchase_price,
      'qty', v_existing.quantity
    );
  end if;

  -- Verify authoritative business ownership & eligibility
  select * into v_store from public.player_store_jobs where id = p_store_id for share;
  if not found or v_store.user_id <> v_user then raise exception 'BUSINESS_ACCESS_DENIED'; end if;
  if v_store.status <> 'active' then raise exception 'BUSINESS_NOT_ACTIVE'; end if;

  v_cat := public._store_to_product_category_v1(v_store.store_type, v_store.category);
  if v_cat is null then raise exception 'UNSUPPORTED_CATEGORY'; end if;

  -- Verify central product exists, is active, is not deleted, and matches business category
  select * into v_prod from public.business_products where id = p_product_id for share;
  if not found or v_prod.is_deleted = true or v_prod.is_active = false then
    raise exception 'PRODUCT_NOT_AVAILABLE';
  end if;
  if v_prod.category <> v_cat then raise exception 'PRODUCT_CATEGORY_MISMATCH'; end if;

  -- Car dealership driving license check (preserves existing gameplay rule)
  if v_store.store_type = 'car_dealer' and to_regclass('public.player_certificates') is not null then
    select exists (
      select 1 from public.player_certificates c
      where c.user_id = v_user and c.is_valid = true
        and (lower(coalesce(c.certificate_name, '')) like '%driv%' or coalesce(c.certificate_name, '') like '%رانندگی%' or coalesce(c.certificate_name, '') like '%گواهینامه%')
    ) into v_has_license;
    if not v_has_license then raise exception 'DRIVING_LICENSE_REQUIRED'; end if;
  end if;

  -- STRICT SERVER-SIDE PRICE CALCULATION (client price is never accepted)
  v_total := v_prod.purchase_price * p_qty;

  select * into v_wallet from public.player_wallets where user_id = v_user for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;
  if coalesce(v_wallet.balance, 0) < v_total then raise exception 'NOT_ENOUGH_CASH'; end if;

  v_new_bal := v_wallet.balance - v_total;
  update public.player_wallets
  set balance = v_new_bal, updated_at = now()
  where user_id = v_user;

  -- Record immutable historical purchase snapshot
  insert into public.business_product_purchases (
    request_id, buyer_id, store_id, product_id, category,
    product_name_snapshot, product_image_snapshot,
    unit_purchase_price, quantity, total_cost
  ) values (
    p_request_id, v_user, v_store.id, v_prod.id, v_cat,
    v_prod.name, v_prod.image_url,
    v_prod.purchase_price, p_qty, v_total
  ) returning id into v_purch_id;

  -- Price-versioned item_key guarantees existing inventory keeps its original historical purchase_price!
  v_inv_key := 'prod:' || v_prod.id::text || ':p' || v_prod.purchase_price::text;

  insert into public.shop_inventory (
    owner_id, shop_type, shop_ref, product_id, item_key, item_name,
    category, image_url, purchase_price, sale_price, stock_qty
  ) values (
    v_user, v_store.store_type, v_store.id::text, v_prod.id, v_inv_key, v_prod.name,
    v_cat, v_prod.image_url, v_prod.purchase_price, v_prod.purchase_price, p_qty
  )
  on conflict (owner_id, shop_type, shop_ref, item_key) do update
    set stock_qty = public.shop_inventory.stock_qty + excluded.stock_qty,
        image_url = excluded.image_url,
        updated_at = now()
  returning id into v_inv_id;

  -- Record ledger transaction in existing wallet_transactions (negative sign matches CHECK constraint)
  v_tx_type := case when v_store.store_type = 'car_dealer' then 'car_dealer_stock_purchase' else 'business_purchase' end;
  insert into public.wallet_transactions (
    user_id, transaction_type, amount, balance_after, idempotency_key, reference_type, reference_id, metadata
  ) values (
    v_user, v_tx_type, -v_total, v_new_bal, 'biz_prod:' || p_request_id::text,
    v_store.store_type, v_prod.id::text,
    jsonb_build_object(
      'store_id', v_store.id,
      'product_id', v_prod.id,
      'product_name', v_prod.name,
      'category', v_cat,
      'unit_purchase_price', v_prod.purchase_price,
      'qty', p_qty,
      'purchase_id', v_purch_id
    )
  );

  return jsonb_build_object(
    'success', true,
    'purchase_id', v_purch_id,
    'inventory_id', v_inv_id,
    'unit_price', v_prod.purchase_price,
    'qty', p_qty,
    'total_cost', v_total,
    'balance', v_new_bal,
    'product_name', v_prod.name
  );
end;
$function$;
revoke all on function public.purchase_business_product_v1(uuid, uuid, integer, uuid) from public, anon;
grant execute on function public.purchase_business_product_v1(uuid, uuid, integer, uuid) to authenticated;

-- 12. Seed starter central catalog from existing project definitions (idempotent; admins can edit/deactivate/add freely)
insert into public.business_products (category, product_key, name, image_url, purchase_price, metadata, is_active)
values
  ('mobile', 'm_flag', 'گوشی پرچم‌دار نکسورا', '/admin/products/cat-mobile.jpg', 1100, '{"tier":"flagship"}', true),
  ('mobile', 'm_watch', 'ساعت هوشمند سری ۹', '/admin/products/cat-mobile.jpg', 420, '{"tier":"accessory"}', true),
  ('mobile', 'm_buds', 'هدفون بی‌سیم نویزکنسل', '/admin/products/cat-mobile.jpg', 240, '{"tier":"accessory"}', true),
  ('jewelry', 'j_ring', 'انگشتر طلای ۱۸ عیار', '/management/safe-jewelry.jpg', 900, '{}', true),
  ('jewelry', 'j_neck', 'گردنبند زمرد', '/management/safe-jewelry.jpg', 2100, '{}', true),
  ('jewelry', 'j_watch', 'ساعت کلاسیک لوکس', '/management/safe-jewelry.jpg', 3400, '{}', true),
  ('car_dealer', 'c_eco_1', 'سدان شهری کومپکت', '/management/card-parking.jpg', 9500, '{"tier":"اقتصادی"}', true),
  ('car_dealer', 'c_mid_2', 'سدان توربو اسپرت', '/management/card-parking.jpg', 32000, '{"tier":"مناسب"}', true),
  ('car_dealer', 'c_lux_1', 'کوپه لاکچری GT', '/management/card-parking.jpg', 68000, '{"tier":"لاکچری"}', true),
  ('car_dealer', 'c_sup_1', 'هایپرکار کربن نکسورا', '/management/card-parking.jpg', 185000, '{"tier":"سوپر لاکچری"}', true),
  ('gun_shop', 'w_knife', 'چاقوی تاکتیکال', '/management/job-gunshop.jpg', 450, '{"kind":"cold"}', true),
  ('gun_shop', 'w_pistol', 'کلت کمری ۹ میلی‌متری', '/management/job-gunshop.jpg', 2400, '{"kind":"firearm"}', true),
  ('gun_shop', 'w_smg', 'مسلسل سبک شهری', '/management/job-gunshop.jpg', 6200, '{"kind":"firearm"}', true)
on conflict (category, product_key) do nothing;
