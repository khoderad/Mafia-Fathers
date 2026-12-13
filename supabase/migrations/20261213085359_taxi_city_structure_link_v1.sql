-- Taxi company identity, safe city-wide aggregate stats, and fleet retirement.
alter table public.player_commercial_offices
  add column if not exists company_name text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.player_commercial_offices'::regclass
      and conname = 'player_commercial_offices_company_name_length'
  ) then
    alter table public.player_commercial_offices
      add constraint player_commercial_offices_company_name_length
      check (company_name is null or char_length(btrim(company_name)) between 2 and 40);
  end if;
end
$$;

drop function if exists public.register_taxi_company_v1();

create function public.register_taxi_company_v1(p_company_name text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  u uuid := auth.uid();
  office text;
  clean_name text := btrim(coalesce(p_company_name, ''));
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  if char_length(clean_name) < 2 or char_length(clean_name) > 40 then
    raise exception 'INVALID_COMPANY_NAME';
  end if;

  select office_type into office
  from public.player_commercial_offices
  where user_id = u and status = 'active'
  for update;

  if not found then raise exception 'ACTIVE_COMMERCIAL_OFFICE_REQUIRED'; end if;
  if office not in ('general', 'taxi') then
    raise exception 'ANOTHER_PROFESSION_ALREADY_ACTIVE';
  end if;

  update public.player_commercial_offices
  set office_type = 'taxi',
      company_name = clean_name,
      updated_at = now()
  where user_id = u and status = 'active';

  return jsonb_build_object('success', true, 'profession', 'taxi', 'company_name', clean_name);
end
$function$;

create or replace function public.get_public_taxi_stats_v1()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;

  return jsonb_build_object(
    'active_taxis',
    (select count(*)::integer
       from public.taxi_fleet f
       join public.player_commercial_offices o
         on o.user_id = f.company_id
        and o.office_type = 'taxi'
        and o.status = 'active'
      where f.status = 'active'),
    'taxi_companies',
    (select count(*)::integer
       from public.player_commercial_offices o
      where o.office_type = 'taxi'
        and o.status = 'active')
  );
end
$function$;

create or replace function public.retire_taxi_fleet_vehicle_v1(p_fleet_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  u uuid := auth.uid();
  f public.taxi_fleet%rowtype;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;

  select * into f
  from public.taxi_fleet
  where id = p_fleet_id
    and company_id = u
    and status = 'active'
  for update;

  if not found then raise exception 'ACTIVE_FLEET_VEHICLE_NOT_FOUND'; end if;

  if exists (
    select 1
    from public.taxi_ride_dispatch d
    where d.company_id = u
      and d.vehicle_id = f.vehicle_id
      and d.status in ('requested', 'active')
  ) then
    raise exception 'VEHICLE_HAS_PENDING_RIDE';
  end if;

  if f.ownership_type = 'rented' and f.rental_contract_id is not null then
    update public.taxi_rental_contracts
    set status = 'terminated'
    where id = f.rental_contract_id
      and taxi_company_id = u
      and status = 'active';
  end if;

  update public.taxi_fleet
  set status = 'inactive'
  where id = f.id;

  return jsonb_build_object('success', true, 'fleet_id', f.id, 'vehicle_id', f.vehicle_id);
end
$function$;

revoke all on function public.register_taxi_company_v1(text) from public, anon;
revoke all on function public.get_public_taxi_stats_v1() from public, anon;
revoke all on function public.retire_taxi_fleet_vehicle_v1(uuid) from public, anon;

grant execute on function public.register_taxi_company_v1(text) to authenticated;
grant execute on function public.get_public_taxi_stats_v1() to authenticated;
grant execute on function public.retire_taxi_fleet_vehicle_v1(uuid) to authenticated;
