-- Prevent clients from bypassing the capital check by calling the low-level
-- storefront registration function directly. Keep the existing public RPC
-- entry points, but route them through the validated job-registration function.

revoke all on function public.register_commercial_storefront_v1(text,uuid,text,text,uuid) from public;
revoke all on function public.register_commercial_storefront_v1(text,uuid,text,text,uuid) from anon;
revoke all on function public.register_commercial_storefront_v1(text,uuid,text,text,uuid) from authenticated;

create or replace function public.register_general_shop_v1(p_unit_id uuid, p_shop_name text, p_shop_type text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
begin
  return public.register_storefront_job_application_v1('general_shop',p_unit_id,p_shop_name,p_shop_type,gen_random_uuid());
end;
$function$;

create or replace function public.register_gun_shop_v1()
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_office public.player_commercial_offices%rowtype;
begin
  select * into v_office
  from public.player_commercial_offices
  where user_id=auth.uid() and status='active'
  for update;
  if not found or v_office.unit_id is null then
    raise exception 'ACTIVE_COMMERCIAL_OFFICE_REQUIRED';
  end if;
  return public.register_storefront_job_application_v1(
    'gun_shop',v_office.unit_id,coalesce(v_office.company_name,'Gun Shop'),null,gen_random_uuid()
  );
end;
$function$;
