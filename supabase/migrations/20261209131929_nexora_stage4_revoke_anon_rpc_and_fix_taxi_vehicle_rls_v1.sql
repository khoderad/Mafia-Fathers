-- Nexora City Stage 4: remove anonymous RPC execution and correct taxi fleet visibility.
revoke execute on all functions in schema public from anon;
revoke execute on all functions in schema public from public;

drop policy if exists player_vehicles_read on public.player_vehicles;
create policy player_vehicles_read on public.player_vehicles
for select to authenticated
using (
  owner_id = (select auth.uid())
  or exists (
    select 1
    from public.taxi_fleet f
    where f.vehicle_id = player_vehicles.id
      and f.company_id = (select auth.uid())
      and f.status = 'active'
  )
);

-- Trigger functions are invoked by PostgreSQL triggers, not by client RPC calls.
revoke execute on function public.require_criminal_career_for_crime_operation_v1() from authenticated;
