-- Secure Deed Transfer & Recipient Lookup for Residential Building Units - Nexora City
-- Reuses existing tables: public.residential_units, public.profiles, public.wallet_economy_requests,
-- public.realtor_listings (optional check), and public.game_logs (optional log).

create or replace function public.lookup_player_for_deed_v1(p_identifier text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_viewer uuid := auth.uid();
  v_raw text := trim(coalesce(p_identifier, ''));
  v_profile record;
  v_uuid uuid;
  v_found boolean := false;
begin
  if v_viewer is null then raise exception 'AUTH_REQUIRED'; end if;
  if v_raw = '' then return null; end if;

  -- Try UUID if formatted like UUID
  if v_raw ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    v_uuid := v_raw::uuid;
    select id, username, full_name, bank_account_number
    into v_profile
    from public.profiles
    where id = v_uuid
    limit 1;
    v_found := found;
  end if;

  -- Try 6-digit Player ID (bank_account_number)
  if not v_found and v_raw ~ '^[0-9]{6}$' then
    select id, username, full_name, bank_account_number
    into v_profile
    from public.profiles
    where bank_account_number = v_raw
    limit 1;
    v_found := found;
  end if;

  -- Fallback: exact username (case-insensitive)
  if not v_found then
    select id, username, full_name, bank_account_number
    into v_profile
    from public.profiles
    where lower(username) = lower(v_raw)
    limit 1;
    v_found := found;
  end if;

  if not v_found then
    return null;
  end if;

  return jsonb_build_object(
    'user_id', v_profile.id,
    'username', v_profile.username,
    'full_name', coalesce(nullif(trim(v_profile.full_name), ''), v_profile.username),
    'bank_account_number', v_profile.bank_account_number,
    'is_self', (v_profile.id = v_viewer)
  );
end;
$function$;
revoke all on function public.lookup_player_for_deed_v1(text) from public, anon;
grant execute on function public.lookup_player_for_deed_v1(text) to authenticated;

create or replace function public.transfer_residential_unit_deed_v1(
  p_unit_id uuid,
  p_recipient_identifier text,
  p_request_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_owner uuid := auth.uid();
  v_raw text := trim(coalesce(p_recipient_identifier, ''));
  v_existing jsonb;
  v_unit record;
  v_recip record;
  v_uuid uuid;
  v_found boolean := false;
  v_owner_name text;
  v_bldg_name text;
  v_response jsonb;
begin
  if v_owner is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_unit_id is null then raise exception 'UNIT_REQUIRED'; end if;
  if p_request_id is null then raise exception 'REQUEST_ID_REQUIRED'; end if;
  if v_raw = '' then raise exception 'RECIPIENT_REQUIRED'; end if;

  -- Idempotency check
  select response into v_existing
  from public.wallet_economy_requests
  where user_id = v_owner and request_id = p_request_id;
  if found then
    return v_existing;
  end if;

  -- Lock the residential unit row to prevent concurrent transfer / sale / purchase
  select id, building_id, unit_number, floor_number, price, owner_id
  into v_unit
  from public.residential_units
  where id = p_unit_id
  for update;

  if not found then raise exception 'UNIT_NOT_FOUND'; end if;
  if v_unit.owner_id is distinct from v_owner then raise exception 'NOT_UNIT_OWNER'; end if;

  -- Prevent transfer if unit is currently listed for sale via Realtor
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'realtor_listings') then
    if exists (select 1 from public.realtor_listings where unit_id = p_unit_id and status = 'active') then
      raise exception 'UNIT_ACTIVE_LISTING';
    end if;
  end if;

  -- Resolve recipient by UUID, 6-digit Player ID (bank_account_number), or username
  if v_raw ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    v_uuid := v_raw::uuid;
    select id, username, full_name, bank_account_number into v_recip
    from public.profiles where id = v_uuid limit 1;
    v_found := found;
  end if;

  if not v_found and v_raw ~ '^[0-9]{6}$' then
    select id, username, full_name, bank_account_number into v_recip
    from public.profiles where bank_account_number = v_raw limit 1;
    v_found := found;
  end if;

  if not v_found then
    select id, username, full_name, bank_account_number into v_recip
    from public.profiles where lower(username) = lower(v_raw) limit 1;
    v_found := found;
  end if;

  if not v_found then raise exception 'RECIPIENT_NOT_FOUND'; end if;
  if v_recip.id = v_owner then raise exception 'CANNOT_TRANSFER_TO_SELF'; end if;

  -- Perform atomic ownership transfer
  update public.residential_units
  set owner_id = v_recip.id
  where id = p_unit_id;

  -- Log to game_logs if present
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'game_logs') then
    select username into v_owner_name from public.profiles where id = v_owner;
    select name into v_bldg_name from public.residential_buildings where id = v_unit.building_id;
    insert into public.game_logs (actor_user_id, actor_name, event_type, summary, metadata)
    values (
      v_owner,
      coalesce(v_owner_name, 'PLAYER'),
      'property_transfer',
      format('سند واحد %s (%s) از %s به %s منتقل شد.', coalesce(v_unit.unit_number::text, ''), coalesce(v_bldg_name, 'ساختمان'), coalesce(v_owner_name, 'PLAYER'), coalesce(v_recip.username, 'PLAYER')),
      jsonb_build_object('unit_id', p_unit_id, 'building_id', v_unit.building_id, 'to_user_id', v_recip.id, 'price', v_unit.price)
    );
  end if;

  v_response := jsonb_build_object(
    'success', true,
    'operation', 'property_mutation',
    'unit_id', p_unit_id,
    'new_owner_id', v_recip.id,
    'new_owner_username', v_recip.username,
    'new_owner_full_name', coalesce(nullif(trim(v_recip.full_name), ''), v_recip.username),
    'new_owner_account', v_recip.bank_account_number
  );

  insert into public.wallet_economy_requests (user_id, request_id, operation, response)
  values (v_owner, p_request_id, 'property_mutation', v_response);

  return v_response;
end;
$function$;
revoke all on function public.transfer_residential_unit_deed_v1(uuid, text, uuid) from public, anon;
grant execute on function public.transfer_residential_unit_deed_v1(uuid, text, uuid) to authenticated;
