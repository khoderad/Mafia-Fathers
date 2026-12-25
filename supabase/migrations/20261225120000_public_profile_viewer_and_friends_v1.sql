-- Nexora City: Public Player Profile Viewer & Real Friend Request System v1
-- 1. Create public.player_friendships with strict RLS (select-only for participants; mutations via SECURITY DEFINER RPCs).
-- 2. Expose send_friend_request_v1, respond_friend_request_v1, cancel_friend_request_v1 RPCs.
-- 3. Upgrade public.get_public_player_profile_v1 to:
--    - Return 6-digit public bank_account_number (NOT wallet/bank balance, NOT email, NOT safe contents).
--    - Enforce server-side privacy strictly for degrees, certificates, job_history, and current_job.
--    - Return authoritative friendship status and friendship_id.

-- ============================================================================
-- 1. Friendships / Friend Requests table
-- ============================================================================
create table if not exists public.player_friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  responded_at timestamptz,
  constraint player_friendships_no_self check (requester_id <> recipient_id)
);

-- Backward compatibility: older deployments used addressee_id and lacked responded_at.
do $migration$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'player_friendships'
      and column_name = 'addressee_id'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'player_friendships'
      and column_name = 'recipient_id'
  ) then
    alter table public.player_friendships rename column addressee_id to recipient_id;
  end if;
end;
$migration$;

alter table public.player_friendships
  add column if not exists responded_at timestamptz;

update public.player_friendships
set responded_at = coalesce(updated_at, created_at)
where status in ('accepted', 'rejected') and responded_at is null;

-- Unordered pair uniqueness: prevents duplicate or reversed duplicate requests/friendships.
create unique index if not exists player_friendships_pair_uidx
  on public.player_friendships (least(requester_id, recipient_id), greatest(requester_id, recipient_id));

create index if not exists player_friendships_requester_idx
  on public.player_friendships (requester_id, status);

create index if not exists player_friendships_recipient_idx
  on public.player_friendships (recipient_id, status);

alter table public.player_friendships enable row level security;
revoke all on public.player_friendships from public, anon, authenticated;
grant select on public.player_friendships to authenticated;

-- Remove legacy direct-write policies; all mutations must go through the validated RPCs.
drop policy if exists "friendships read participants" on public.player_friendships;
drop policy if exists "friendships respond request" on public.player_friendships;
drop policy if exists "friendships send request" on public.player_friendships;
drop policy if exists player_friendships_read_own on public.player_friendships;
create policy player_friendships_read_own on public.player_friendships
  for select to authenticated
  using (auth.uid() = requester_id or auth.uid() = recipient_id);

-- ============================================================================
-- 2. RPC: Send Friend Request
-- ============================================================================
create or replace function public.send_friend_request_v1(p_target_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_viewer uuid := auth.uid();
  v_existing public.player_friendships%rowtype;
  v_id uuid;
begin
  if v_viewer is null then
    raise exception 'AUTH_REQUIRED';
  end if;
  if p_target_user_id is null then
    raise exception 'PLAYER_NOT_FOUND';
  end if;
  if p_target_user_id = v_viewer then
    raise exception 'SELF_REQUEST_NOT_ALLOWED';
  end if;
  if not exists (select 1 from public.profiles where id = p_target_user_id) then
    raise exception 'PLAYER_NOT_FOUND';
  end if;

  select * into v_existing
  from public.player_friendships
  where least(requester_id, recipient_id) = least(v_viewer, p_target_user_id)
    and greatest(requester_id, recipient_id) = greatest(v_viewer, p_target_user_id)
  for update;

  if found then
    if v_existing.status = 'accepted' then
      raise exception 'ALREADY_FRIENDS';
    elsif v_existing.status = 'pending' then
      if v_existing.requester_id = v_viewer then
        raise exception 'FRIEND_REQUEST_ALREADY_SENT';
      else
        raise exception 'FRIEND_REQUEST_INCOMING';
      end if;
    else
      -- Previous request was rejected: allow sending a fresh request cleanly.
      update public.player_friendships
      set requester_id = v_viewer,
          recipient_id = p_target_user_id,
          status = 'pending',
          created_at = now(),
          updated_at = now(),
          responded_at = null
      where id = v_existing.id
      returning id into v_id;

      return jsonb_build_object(
        'friendship_id', v_id,
        'status', 'pending_outgoing'
      );
    end if;
  end if;

  insert into public.player_friendships (requester_id, recipient_id, status)
  values (v_viewer, p_target_user_id, 'pending')
  returning id into v_id;

  return jsonb_build_object(
    'friendship_id', v_id,
    'status', 'pending_outgoing'
  );
end;
$function$;

revoke all on function public.send_friend_request_v1(uuid) from public, anon;
grant execute on function public.send_friend_request_v1(uuid) to authenticated;

-- ============================================================================
-- 3. RPC: Respond to Incoming Friend Request (recipient only)
-- ============================================================================
create or replace function public.respond_friend_request_v1(
  p_friendship_id uuid,
  p_accept boolean
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_viewer uuid := auth.uid();
  v_row public.player_friendships%rowtype;
begin
  if v_viewer is null then
    raise exception 'AUTH_REQUIRED';
  end if;
  if p_friendship_id is null then
    raise exception 'FRIEND_REQUEST_NOT_FOUND';
  end if;

  select * into v_row
  from public.player_friendships
  where id = p_friendship_id
  for update;

  if not found then
    raise exception 'FRIEND_REQUEST_NOT_FOUND';
  end if;
  if v_row.recipient_id <> v_viewer then
    raise exception 'FORBIDDEN_FRIEND_ACTION';
  end if;
  if v_row.status <> 'pending' then
    raise exception 'FRIEND_REQUEST_NOT_PENDING';
  end if;

  if p_accept then
    update public.player_friendships
    set status = 'accepted',
        updated_at = now(),
        responded_at = now()
    where id = v_row.id;

    return jsonb_build_object(
      'friendship_id', v_row.id,
      'status', 'friends'
    );
  else
    update public.player_friendships
    set status = 'rejected',
        updated_at = now(),
        responded_at = now()
    where id = v_row.id;

    return jsonb_build_object(
      'friendship_id', v_row.id,
      'status', 'none'
    );
  end if;
end;
$function$;

revoke all on function public.respond_friend_request_v1(uuid, boolean) from public, anon;
grant execute on function public.respond_friend_request_v1(uuid, boolean) to authenticated;

-- ============================================================================
-- 4. RPC: Cancel Outgoing Pending Friend Request (requester only)
-- ============================================================================
create or replace function public.cancel_friend_request_v1(p_friendship_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_viewer uuid := auth.uid();
  v_row public.player_friendships%rowtype;
begin
  if v_viewer is null then
    raise exception 'AUTH_REQUIRED';
  end if;
  if p_friendship_id is null then
    raise exception 'FRIEND_REQUEST_NOT_FOUND';
  end if;

  select * into v_row
  from public.player_friendships
  where id = p_friendship_id
  for update;

  if not found then
    raise exception 'FRIEND_REQUEST_NOT_FOUND';
  end if;
  if v_row.requester_id <> v_viewer then
    raise exception 'FORBIDDEN_FRIEND_ACTION';
  end if;
  if v_row.status <> 'pending' then
    raise exception 'FRIEND_REQUEST_NOT_PENDING';
  end if;

  delete from public.player_friendships where id = v_row.id;

  return jsonb_build_object(
    'friendship_id', null,
    'status', 'none'
  );
end;
$function$;

revoke all on function public.cancel_friend_request_v1(uuid) from public, anon;
grant execute on function public.cancel_friend_request_v1(uuid) to authenticated;

-- ============================================================================
-- 5. Upgrade Privacy-Enforced Public Profile RPC
-- ============================================================================
create or replace function public.get_public_player_profile_v1(p_target_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_viewer uuid := auth.uid();
  v_profile record;
  v_is_self boolean;
  v_show_resume boolean;
  v_show_jobs boolean;
  v_degrees_ready boolean := (to_regclass('public.player_degrees') is not null);
  v_certs_ready boolean := (to_regclass('public.player_certificates') is not null);
  v_jobs_ready boolean := (to_regclass('public.player_job_history') is not null);
  v_degrees jsonb := '[]'::jsonb;
  v_certificates jsonb := '[]'::jsonb;
  v_jobs jsonb := '[]'::jsonb;
  v_career record;
  v_friendship public.player_friendships%rowtype;
  v_friend_status text := 'none';
  v_friend_id uuid := null;
begin
  if v_viewer is null then
    raise exception 'AUTH_REQUIRED';
  end if;
  if p_target_user_id is null then
    return null;
  end if;

  select id, username, full_name, avatar_url, bank_account_number, character_age, character_gender,
         level, xp, created_at, show_resume_public, show_job_history_public
  into v_profile
  from public.profiles
  where id = p_target_user_id;

  if not found then
    return null;
  end if;

  v_is_self := (v_viewer = v_profile.id);
  v_show_resume := coalesce(v_profile.show_resume_public, false);
  v_show_jobs := coalesce(v_profile.show_job_history_public, false);

  -- STRICT SERVER-SIDE PRIVACY: only return resume items if owner OR owner enabled show_resume_public.
  if v_is_self or v_show_resume then
    if v_degrees_ready then
      select coalesce(jsonb_agg(jsonb_build_object(
        'degree_code', d.degree_code,
        'issued_at', d.issued_at
      ) order by d.issued_at desc), '[]'::jsonb)
      into v_degrees
      from public.player_degrees d
      where d.user_id = v_profile.id;
    end if;

    if v_certs_ready then
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', c.id,
        'certificate_name', c.certificate_name,
        'issued_at', c.issued_at,
        'is_valid', c.is_valid
      ) order by c.issued_at desc), '[]'::jsonb)
      into v_certificates
      from public.player_certificates c
      where c.user_id = v_profile.id;
    end if;
  end if;

  -- STRICT SERVER-SIDE PRIVACY: only return job history/active job if owner OR owner enabled show_job_history_public.
  if v_is_self or v_show_jobs then
    if v_jobs_ready then
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', j.id,
        'job_id', j.job_id,
        'job_title', j.job_title,
        'job_icon', j.job_icon,
        'started_at', j.started_at,
        'ended_at', j.ended_at,
        'last_level', j.last_level,
        'end_reason', j.end_reason,
        'is_current', j.is_current
      ) order by j.is_current desc, j.started_at desc), '[]'::jsonb)
      into v_jobs
      from public.player_job_history j
      where j.user_id = v_profile.id;
    end if;

    -- Fallback to active career_state ONLY if privacy allows and no current job row exists in history.
    if to_regclass('public.player_career_state') is not null
       and not exists (
         select 1 from jsonb_array_elements(v_jobs) elem
         where coalesce((elem->>'is_current')::boolean, false) = true
       ) then
      select career_id, career_rank, updated_at
      into v_career
      from public.player_career_state
      where user_id = v_profile.id
        and career_id is not null;

      if found and v_career.career_id is not null then
        v_jobs := jsonb_build_array(jsonb_build_object(
          'id', 'active-' || v_career.career_id,
          'job_id', v_career.career_id,
          'job_title', v_career.career_id,
          'job_icon', '💼',
          'started_at', v_career.updated_at,
          'ended_at', null,
          'last_level', least(3, greatest(1, coalesce(v_career.career_rank, 1))),
          'end_reason', 'active',
          'is_current', true
        )) || v_jobs;
      end if;
    end if;
  end if;

  -- Friendship state relative to authenticated viewer.
  if v_is_self then
    v_friend_status := 'self';
  else
    select * into v_friendship
    from public.player_friendships
    where least(requester_id, recipient_id) = least(v_viewer, v_profile.id)
      and greatest(requester_id, recipient_id) = greatest(v_viewer, v_profile.id)
    limit 1;

    if found then
      v_friend_id := v_friendship.id;
      if v_friendship.status = 'accepted' then
        v_friend_status := 'friends';
      elsif v_friendship.status = 'pending' then
        v_friend_status := case
          when v_friendship.requester_id = v_viewer then 'pending_outgoing'
          else 'pending_incoming'
        end;
      else
        v_friend_status := 'none';
        v_friend_id := null;
      end if;
    end if;
  end if;

  -- NOTE: email, cash balance, bank balance, safe_balance, and jewelry are NEVER returned here.
  return jsonb_build_object(
    'user_id', v_profile.id,
    'is_self', v_is_self,
    'username', v_profile.username,
    'full_name', v_profile.full_name,
    'avatar_url', v_profile.avatar_url,
    'bank_account_number', v_profile.bank_account_number,
    'character_age', v_profile.character_age,
    'character_gender', v_profile.character_gender,
    'level', coalesce(v_profile.level, 1),
    'xp', coalesce(v_profile.xp, 0),
    'created_at', v_profile.created_at,
    'show_resume_public', v_show_resume,
    'show_job_history_public', v_show_jobs,
    'degrees_ready', v_degrees_ready,
    'certificates_ready', v_certs_ready,
    'job_history_ready', v_jobs_ready,
    'degrees', v_degrees,
    'certificates', v_certificates,
    'job_history', v_jobs,
    'friendship_status', v_friend_status,
    'friendship_id', v_friend_id
  );
end;
$function$;

revoke all on function public.get_public_player_profile_v1(uuid) from public, anon;
grant execute on function public.get_public_player_profile_v1(uuid) to authenticated;
