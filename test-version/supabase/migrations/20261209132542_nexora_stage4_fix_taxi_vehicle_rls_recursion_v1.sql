-- Break the player_vehicles <-> taxi_fleet RLS recursion.
create or replace function public.is_active_taxi_fleet_vehicle(p_vehicle_id uuid, p_company_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select p_company_id = (select auth.uid())
    and exists (
      select 1
      from public.taxi_fleet f
      where f.vehicle_id = p_vehicle_id
        and f.company_id = p_company_id
        and f.status = 'active'
    );
$function$;

revoke all on function public.is_active_taxi_fleet_vehicle(uuid, uuid) from public, anon;
grant execute on function public.is_active_taxi_fleet_vehicle(uuid, uuid) to authenticated;

drop policy if exists player_vehicles_read on public.player_vehicles;
create policy player_vehicles_read on public.player_vehicles
for select to authenticated
using (
  owner_id = (select auth.uid())
  or public.is_active_taxi_fleet_vehicle(id, (select auth.uid()))
);
