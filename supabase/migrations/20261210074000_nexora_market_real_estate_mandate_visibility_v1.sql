-- Limit real-estate mandate visibility to active marketplace entries and involved parties.
-- Active listings remain discoverable; historical/revoked mandates stay private to owner, agent, and city admins.
drop policy if exists real_estate_mandates_read on public.real_estate_mandates;

create policy real_estate_mandates_read
on public.real_estate_mandates
for select
to authenticated
using (
  status = 'active'
  or owner_id = (select auth.uid())
  or agent_id = (select auth.uid())
  or public.is_city_admin()
);
