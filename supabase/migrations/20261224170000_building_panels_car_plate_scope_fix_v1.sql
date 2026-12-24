-- Fix PL/pgSQL variable/column ambiguity in car purchase plate generation.
create or replace function public.buy_dealership_car_v1(
  p_car_key text,p_car_name text,p_price bigint,p_request_id uuid
) returns jsonb
language plpgsql security definer set search_path=''
as $function$
declare
  u uuid:=auth.uid();
  w public.player_wallets%rowtype;
  c public.car_dealer_catalog%rowtype;
  has_lic boolean;
  v_plate text;
  r jsonb;
  k text;
  car_label text;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_request_id is null or p_car_key is null then raise exception 'INVALID_REQUEST'; end if;

  select * into w from public.player_wallets where user_id=u for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;

  select response into r
  from public.building_service_requests
  where user_id=u and operation='car_buy' and request_id=p_request_id;
  if r is not null then return r || jsonb_build_object('replayed',true); end if;

  select * into c from public.car_dealer_catalog where id=p_car_key and active=true;
  if not found then raise exception 'CAR_NOT_AVAILABLE'; end if;

  select exists(
    select 1 from public.player_certificates x
    where x.user_id=u and x.is_valid=true
      and (lower(coalesce(x.certificate_name,'')) like '%driv%'
        or coalesce(x.certificate_name,'') like '%رانندگی%'
        or coalesce(x.certificate_name,'') like '%گواهینامه%')
  ) into has_lic;
  if not has_lic then raise exception 'DRIVING_LICENSE_REQUIRED'; end if;
  if w.balance<c.purchase_price then raise exception 'NOT_ENOUGH_CASH'; end if;

  update public.player_wallets
  set balance=balance-c.purchase_price,updated_at=now()
  where user_id=u returning * into w;

  car_label:=trim(c.brand||' '||c.model);
  loop
    v_plate:='NX-'||lpad(floor(random()*900000+100000)::text,6,'0');
    exit when not exists(
      select 1 from public.player_vehicles pv
      where pv.owner_id=u and pv.plate=v_plate
    );
  end loop;

  insert into public.player_vehicles(owner_id,make_model,plate,base_price,condition_percent,status)
  values(u,car_label,v_plate,c.purchase_price,100,'parked');

  k:='building:car_buy:'||p_request_id::text;
  insert into public.wallet_transactions(
    user_id,transaction_type,amount,balance_after,idempotency_key,reference_type,reference_id,metadata
  ) values(
    u,'vehicle_purchase',-c.purchase_price,w.balance,k,'car_catalog',c.id,
    jsonb_build_object('brand',c.brand,'model',c.model,'plate',v_plate)
  );

  r:=jsonb_build_object(
    'success',true,'plate',v_plate,'make_model',car_label,
    'price',c.purchase_price,'balance',w.balance
  );
  insert into public.building_service_requests values(u,'car_buy',p_request_id,r,now());
  return r;
end;
$function$;
revoke all on function public.buy_dealership_car_v1(text,text,bigint,uuid) from public,anon;
grant execute on function public.buy_dealership_car_v1(text,text,bigint,uuid) to authenticated;
