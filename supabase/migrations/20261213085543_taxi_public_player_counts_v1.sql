-- Count taxi profession players, including active company drivers, without exposing identities.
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
    'taxi_players',
    (select count(*)::integer
       from (
         select o.user_id as player_id
           from public.player_commercial_offices o
          where o.office_type = 'taxi'
            and o.status = 'active'
         union
         select d.driver_id as player_id
           from public.taxi_company_drivers d
           join public.player_commercial_offices o
             on o.user_id = d.company_id
            and o.office_type = 'taxi'
            and o.status = 'active'
          where d.status = 'active'
       ) taxi_players)
  );
end
$function$;

revoke all on function public.get_public_taxi_stats_v1() from public, anon;
grant execute on function public.get_public_taxi_stats_v1() to authenticated;
