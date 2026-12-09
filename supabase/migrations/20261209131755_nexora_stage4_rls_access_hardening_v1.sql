-- Nexora City Stage 4: row-level access hardening
-- Fix lawyer case/event scope and restrict private gun-shop inventory.

drop policy if exists legal_cases_read on public.legal_cases;
create policy legal_cases_read on public.legal_cases
for select to authenticated
using (
  plaintiff_id = (select auth.uid())
  or defendant_id = (select auth.uid())
  or exists (
    select 1 from public.lawyer_case_contracts c
    where c.case_id = legal_cases.id
      and c.lawyer_id = (select auth.uid())
  )
  or (
    status = 'filed'
    and exists (
      select 1 from public.player_commercial_offices o
      where o.user_id = (select auth.uid())
        and o.office_type = 'lawyer'
        and o.status = 'active'
    )
  )
  or (
    status in ('filed', 'represented')
    and exists (
      select 1 from public.player_judicial_appointments j
      where j.user_id = (select auth.uid()) and j.status = 'active'
    )
  )
  or public.is_city_admin()
);

drop policy if exists legal_events_read on public.legal_case_events;
create policy legal_events_read on public.legal_case_events
for select to authenticated
using (
  exists (
    select 1 from public.legal_cases c
    where c.id = legal_case_events.case_id
      and (c.plaintiff_id = (select auth.uid()) or c.defendant_id = (select auth.uid()))
  )
  or exists (
    select 1 from public.lawyer_case_contracts l
    where l.case_id = legal_case_events.case_id
      and l.lawyer_id = (select auth.uid())
  )
  or exists (
    select 1 from public.player_judicial_appointments j
    where j.user_id = (select auth.uid()) and j.status = 'active'
  )
  or public.is_city_admin()
);

drop policy if exists gun_inventory_read on public.gun_shop_inventory;
create policy gun_inventory_read on public.gun_shop_inventory
for select to authenticated
using (
  shop_owner = (select auth.uid())
  or exists (
    select 1 from public.gun_shop_employees e
    where e.shop_owner = gun_shop_inventory.shop_owner
      and e.employee_id = (select auth.uid())
      and e.status = 'active'
  )
);
