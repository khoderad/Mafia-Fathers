-- Enforce one university degree per seven days and staged driving-license issuance.
-- Existing issued records remain valid; cooldowns are calculated from their issued_at timestamps.

create or replace function public.start_degree_enrollment_v1(p_degree_code text, p_request_id uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare
  u uuid := auth.uid();
  fee bigint;
  w public.player_wallets%rowtype;
  rowx public.player_degree_enrollments%rowtype;
  r jsonb;
  k text;
  last_issued_at timestamptz;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  perform public.assert_player_not_jailed_v1(u);
  if p_request_id is null then raise exception 'INVALID_REQUEST'; end if;
  fee := case p_degree_code when 'nursing' then 5000 when 'officer' then 3000 when 'management' then 3000 else null end;
  if fee is null then raise exception 'INVALID_DEGREE'; end if;

  select * into w from public.player_wallets where user_id = u for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;
  select response into r from public.building_service_requests
    where user_id = u and operation = 'degree_enroll' and request_id = p_request_id;
  if r is not null then return r || jsonb_build_object('replayed', true); end if;

  if exists (select 1 from public.player_degrees where user_id = u and degree_code = p_degree_code) then
    raise exception 'DEGREE_ALREADY_OWNED';
  end if;
  if exists (select 1 from public.player_degree_enrollments where user_id = u and status = 'in_progress') then
    raise exception 'ENROLLMENT_IN_PROGRESS';
  end if;
  select max(issued_at) into last_issued_at from public.player_degrees where user_id = u;
  if last_issued_at is not null and last_issued_at + interval '7 days' > now() then
    raise exception 'DEGREE_COOLDOWN_ACTIVE';
  end if;
  if w.balance < fee then raise exception 'NOT_ENOUGH_CASH'; end if;

  update public.player_wallets set balance = balance - fee, updated_at = now()
    where user_id = u returning * into w;
  insert into public.player_degree_enrollments(user_id, degree_code, fee_paid, completes_at)
    values (u, p_degree_code, fee, now() + interval '24 hours') returning * into rowx;
  k := 'building:degree_enroll:' || p_request_id::text;
  insert into public.wallet_transactions(user_id, transaction_type, amount, balance_after, idempotency_key, reference_type, reference_id, metadata)
    values (u, 'education_fee', -fee, w.balance, k, 'degree_enrollment', rowx.id::text, jsonb_build_object('degree_code', p_degree_code));
  r := jsonb_build_object('success', true, 'enrollment_id', rowx.id, 'completes_at', rowx.completes_at);
  insert into public.building_service_requests values (u, 'degree_enroll', p_request_id, r, now());
  return r;
end;
$function$;

create or replace function public.claim_degree_enrollment_v1(p_enrollment_id uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare
  u uuid := auth.uid();
  rowx public.player_degree_enrollments%rowtype;
  w public.player_wallets%rowtype;
  last_issued_at timestamptz;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  perform public.assert_player_not_jailed_v1(u);
  select * into rowx from public.player_degree_enrollments where id = p_enrollment_id for update;
  if not found or rowx.user_id <> u then raise exception 'ENROLLMENT_NOT_FOUND'; end if;
  if rowx.status = 'claimed' then return jsonb_build_object('success', true, 'degree_code', rowx.degree_code, 'replayed', true); end if;
  if rowx.status <> 'in_progress' then raise exception 'INVALID_ENROLLMENT_STATUS'; end if;
  if rowx.completes_at > now() then raise exception 'NOT_READY_YET'; end if;

  select * into w from public.player_wallets where user_id = u for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;
  if exists (select 1 from public.player_degrees where user_id = u and degree_code = rowx.degree_code) then
    update public.player_degree_enrollments set status = 'claimed' where id = rowx.id;
    return jsonb_build_object('success', true, 'degree_code', rowx.degree_code, 'replayed', true);
  end if;
  select max(issued_at) into last_issued_at from public.player_degrees where user_id = u;
  if last_issued_at is not null and last_issued_at + interval '7 days' > now() then
    raise exception 'DEGREE_COOLDOWN_ACTIVE';
  end if;

  insert into public.player_degrees(user_id, degree_code, issued_at) values (u, rowx.degree_code, now())
    on conflict (user_id, degree_code) do nothing;
  update public.player_degree_enrollments set status = 'claimed' where id = rowx.id;
  return jsonb_build_object('success', true, 'degree_code', rowx.degree_code);
end;
$function$;

create or replace function public.start_driving_license_v1(p_level smallint, p_request_id uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare
  u uuid := auth.uid();
  fee bigint;
  hrs integer;
  w public.player_wallets%rowtype;
  rowx public.player_license_enrollments%rowtype;
  r jsonb;
  k text;
  level1_issued_at timestamptz;
  level2_issued_at timestamptz;
  level3_issued_at timestamptz;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  perform public.assert_player_not_jailed_v1(u);
  if p_request_id is null then raise exception 'INVALID_REQUEST'; end if;
  if p_level = 1 then fee := 1000; hrs := 6;
  elsif p_level = 2 then fee := 2000; hrs := 24;
  elsif p_level = 3 then fee := 3000; hrs := 48;
  else raise exception 'INVALID_LEVEL'; end if;

  select * into w from public.player_wallets where user_id = u for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;
  select response into r from public.building_service_requests
    where user_id = u and operation = 'driving_license_start' and request_id = p_request_id;
  if r is not null then return r || jsonb_build_object('replayed', true); end if;

  select
    max(issued_at) filter (where certificate_name in ('گواهینامه رانندگی سطح 1', 'گواهینامه رانندگی سطح ۱')),
    max(issued_at) filter (where certificate_name in ('گواهینامه رانندگی سطح 2', 'گواهینامه رانندگی سطح ۲')),
    max(issued_at) filter (where certificate_name in ('گواهینامه رانندگی سطح 3', 'گواهینامه رانندگی سطح ۳'))
  into level1_issued_at, level2_issued_at, level3_issued_at
  from public.player_certificates where user_id = u and is_valid = true;

  if p_level = 1 then
    if level1_issued_at is not null then raise exception 'LICENSE_ALREADY_OWNED'; end if;
  elsif p_level = 2 then
    if level1_issued_at is null then raise exception 'LICENSE_LEVEL_1_REQUIRED'; end if;
    if level2_issued_at is not null then raise exception 'LICENSE_ALREADY_OWNED'; end if;
    if level1_issued_at + interval '3 days' > now() then raise exception 'LICENSE_COOLDOWN_3_DAYS'; end if;
  elsif p_level = 3 then
    if level1_issued_at is null or level2_issued_at is null then raise exception 'LICENSE_LEVELS_1_AND_2_REQUIRED'; end if;
    if level3_issued_at is not null then raise exception 'LICENSE_ALREADY_OWNED'; end if;
    if level2_issued_at + interval '5 days' > now() then raise exception 'LICENSE_COOLDOWN_5_DAYS'; end if;
  end if;

  if exists (select 1 from public.player_license_enrollments where user_id = u and status = 'in_progress') then
    raise exception 'ENROLLMENT_IN_PROGRESS';
  end if;
  if w.balance < fee then raise exception 'NOT_ENOUGH_CASH'; end if;
  update public.player_wallets set balance = balance - fee, updated_at = now()
    where user_id = u returning * into w;
  insert into public.player_license_enrollments(user_id, license_level, fee_paid, completes_at)
    values (u, p_level, fee, now() + make_interval(hours => hrs)) returning * into rowx;
  k := 'building:driving_license_start:' || p_request_id::text;
  insert into public.wallet_transactions(user_id, transaction_type, amount, balance_after, idempotency_key, reference_type, reference_id, metadata)
    values (u, 'license_fee', -fee, w.balance, k, 'driving_license_enrollment', rowx.id::text, jsonb_build_object('level', p_level));
  r := jsonb_build_object('success', true, 'enrollment_id', rowx.id, 'completes_at', rowx.completes_at);
  insert into public.building_service_requests values (u, 'driving_license_start', p_request_id, r, now());
  return r;
end;
$function$;

create or replace function public.claim_driving_license_v1(p_enrollment_id uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare
  u uuid := auth.uid();
  rowx public.player_license_enrollments%rowtype;
  w public.player_wallets%rowtype;
  nm text;
  level1_issued_at timestamptz;
  level2_issued_at timestamptz;
  level3_issued_at timestamptz;
begin
  if u is null then raise exception 'AUTH_REQUIRED'; end if;
  perform public.assert_player_not_jailed_v1(u);
  select * into rowx from public.player_license_enrollments where id = p_enrollment_id for update;
  if not found or rowx.user_id <> u then raise exception 'ENROLLMENT_NOT_FOUND'; end if;
  nm := format('گواهینامه رانندگی سطح %s', rowx.license_level);
  if rowx.status = 'claimed' then return jsonb_build_object('success', true, 'certificate_name', nm, 'replayed', true); end if;
  if rowx.status <> 'in_progress' then raise exception 'INVALID_ENROLLMENT_STATUS'; end if;
  if rowx.completes_at > now() then raise exception 'NOT_READY_YET'; end if;

  select * into w from public.player_wallets where user_id = u for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;
  select
    max(issued_at) filter (where certificate_name in ('گواهینامه رانندگی سطح 1', 'گواهینامه رانندگی سطح ۱')),
    max(issued_at) filter (where certificate_name in ('گواهینامه رانندگی سطح 2', 'گواهینامه رانندگی سطح ۲')),
    max(issued_at) filter (where certificate_name in ('گواهینامه رانندگی سطح 3', 'گواهینامه رانندگی سطح ۳'))
  into level1_issued_at, level2_issued_at, level3_issued_at
  from public.player_certificates where user_id = u and is_valid = true;

  if rowx.license_level = 1 then
    if level1_issued_at is not null then
      update public.player_license_enrollments set status = 'claimed' where id = rowx.id;
      return jsonb_build_object('success', true, 'certificate_name', nm, 'replayed', true);
    end if;
  elsif rowx.license_level = 2 then
    if level1_issued_at is null then raise exception 'LICENSE_LEVEL_1_REQUIRED'; end if;
    if level2_issued_at is not null then
      update public.player_license_enrollments set status = 'claimed' where id = rowx.id;
      return jsonb_build_object('success', true, 'certificate_name', nm, 'replayed', true);
    end if;
    if level1_issued_at + interval '3 days' > now() then raise exception 'LICENSE_COOLDOWN_3_DAYS'; end if;
  elsif rowx.license_level = 3 then
    if level1_issued_at is null or level2_issued_at is null then raise exception 'LICENSE_LEVELS_1_AND_2_REQUIRED'; end if;
    if level3_issued_at is not null then
      update public.player_license_enrollments set status = 'claimed' where id = rowx.id;
      return jsonb_build_object('success', true, 'certificate_name', nm, 'replayed', true);
    end if;
    if level2_issued_at + interval '5 days' > now() then raise exception 'LICENSE_COOLDOWN_5_DAYS'; end if;
  else
    raise exception 'INVALID_LEVEL';
  end if;

  insert into public.player_certificates(user_id, certificate_name, issued_at, is_valid)
    values (u, nm, now(), true);
  update public.player_license_enrollments set status = 'claimed' where id = rowx.id;
  return jsonb_build_object('success', true, 'certificate_name', nm);
end;
$function$;

revoke all on function public.start_degree_enrollment_v1(text, uuid) from public, anon;
revoke all on function public.claim_degree_enrollment_v1(uuid) from public, anon;
revoke all on function public.start_driving_license_v1(smallint, uuid) from public, anon;
revoke all on function public.claim_driving_license_v1(uuid) from public, anon;
grant execute on function public.start_degree_enrollment_v1(text, uuid) to authenticated;
grant execute on function public.claim_degree_enrollment_v1(uuid) to authenticated;
grant execute on function public.start_driving_license_v1(smallint, uuid) to authenticated;
grant execute on function public.claim_driving_license_v1(uuid) to authenticated;
