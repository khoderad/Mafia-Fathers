-- Lifetime taxi income aggregates for company owners.
create or replace function public.get_taxi_company_financials_v1()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  u uuid := auth.uid();
  result jsonb;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  if not exists (
    select 1 from public.player_commercial_offices
    where user_id = u and office_type = 'taxi' and status = 'active'
  ) then
    raise exception 'TAXI_COMPANY_REQUIRED';
  end if;

  select jsonb_build_object(
    'fixed_income',
    coalesce(sum(w.amount) filter (
      where w.reference_type = 'taxi_daily_base' and w.amount > 0
    ), 0),
    'total_earned',
    coalesce(sum(w.amount) filter (
      where w.reference_type in ('taxi_ride', 'taxi_daily_base') and w.amount > 0
    ), 0),
    'vehicle_income',
    coalesce((
      select jsonb_agg(jsonb_build_object(
        'vehicle_id', v.vehicle_id,
        'income', v.income
      ))
      from (
        select w2.metadata->>'vehicle_id' as vehicle_id, sum(w2.amount)::bigint as income
        from public.wallet_transactions w2
        where w2.user_id = u
          and w2.reference_type = 'taxi_ride'
          and w2.amount > 0
          and nullif(w2.metadata->>'vehicle_id', '') is not null
        group by w2.metadata->>'vehicle_id'
      ) v
    ), '[]'::jsonb)
  )
  into result
  from public.wallet_transactions w
  where w.user_id = u;

  return coalesce(result, '{}'::jsonb);
end
$function$;

revoke all on function public.get_taxi_company_financials_v1() from public, anon;
grant execute on function public.get_taxi_company_financials_v1() to authenticated;
