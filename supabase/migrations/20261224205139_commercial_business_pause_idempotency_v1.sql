-- Make business pause retries safe and prevent duplicate close-history events.
create or replace function public.pause_commercial_business_v1(
  p_unit_id uuid,
  p_request_id uuid default gen_random_uuid()
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  u uuid := auth.uid();
  v_unit public.residential_units%rowtype;
  r jsonb;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_unit_id is null or p_request_id is null then raise exception 'INVALID_REQUEST'; end if;

  select response into r
  from public.building_service_requests
  where user_id = u
    and operation = 'commercial_business_pause'
    and request_id = p_request_id;
  if r is not null then
    return r || jsonb_build_object('replayed', true);
  end if;

  select * into v_unit
  from public.residential_units
  where id = p_unit_id
  for update;

  if not found or v_unit.owner_id is distinct from u then
    raise exception 'NOT_UNIT_OWNER';
  end if;
  if v_unit.property_use not in ('commercial', 'shop') then
    raise exception 'NOT_COMMERCIAL_UNIT';
  end if;
  if v_unit.business_status <> 'active' then
    raise exception 'BUSINESS_NOT_ACTIVE';
  end if;

  perform public._archive_unit_business_v1(
    p_unit_id, u, 'temporarily_closed', true
  );

  insert into public.unit_ownership_history (
    unit_id, event_type, from_user_id, to_user_id, metadata
  ) values (
    p_unit_id, 'business_close', u, u,
    jsonb_build_object(
      'preserved_xp', v_unit.business_xp,
      'preserved_level', v_unit.business_level
    )
  );

  r := jsonb_build_object(
    'success', true,
    'unit_id', p_unit_id,
    'business_status', 'owned_inactive'
  );

  insert into public.building_service_requests (
    user_id, operation, request_id, response, created_at
  ) values (
    u, 'commercial_business_pause', p_request_id, r, now()
  );

  return r;
end;
$function$;

revoke all on function public.pause_commercial_business_v1(uuid, uuid) from public, anon;
grant execute on function public.pause_commercial_business_v1(uuid, uuid) to authenticated;
