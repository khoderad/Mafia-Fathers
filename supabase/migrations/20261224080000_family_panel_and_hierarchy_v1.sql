-- Family Panel, Invites, Motto/Header Customization & Role Hierarchy - Nexora City
-- Roles:
--   leader     (رهبر)          - ONLY 1 per family; creator is leader; promoting another leader demotes previous leader to counselor
--   counselor  (مشاور)         - multiple allowed; can kick unofficial & official; can promote unofficial -> official
--   official   (عضو رسمی)      - multiple allowed; can kick unofficial
--   unofficial (عضو غیر رسمی)  - default on join; no management powers

-- 1. Safely extend existing public.families table
alter table public.families
  add column if not exists motto text default '',
  add column if not exists header_bg_url text,
  add column if not exists created_by uuid references auth.users(id) on delete set null;

-- 2. Normalize helper for family roles (supports legacy role labels cleanly)
create or replace function public.normalize_family_role(p_role text)
returns text
language sql
immutable
as $function$
  select case lower(trim(coalesce(p_role, 'unofficial')))
    when 'leader' then 'leader'
    when 'boss' then 'leader'
    when 'owner' then 'leader'
    when 'don' then 'leader'
    when 'counselor' then 'counselor'
    when 'advisor' then 'counselor'
    when 'consigliere' then 'counselor'
    when 'underboss' then 'counselor'
    when 'official' then 'official'
    when 'member' then 'official'
    when 'capo' then 'official'
    when 'soldier' then 'official'
    else 'unofficial'
  end;
$function$;

-- Relax any rigid legacy role check on family_memberships so the 4 Nexora roles always work
do $$
declare
  v_con record;
begin
  for v_con in
    select c.conname
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public'
      and t.relname = 'family_memberships'
      and c.contype = 'c'
      and pg_get_constraintdef(c.oid) ilike '%role%'
  loop
    execute format('alter table public.family_memberships drop constraint if exists %I', v_con.conname);
  end loop;
end $$;

alter table public.family_memberships
  add constraint family_memberships_role_check
  check (lower(role) = any (array[
    'leader','counselor','official','unofficial',
    'boss','owner','don','advisor','consigliere','underboss',
    'member','capo','soldier','associate','recruit'
  ]::text[]));

-- Normalize legacy labels before enforcing the one-leader invariant.
update public.family_memberships
set role = public.normalize_family_role(role)
where role <> public.normalize_family_role(role);

-- Refuse to guess if existing data has multiple or missing leaders.
do $
declare
  v_bad_family uuid;
begin
  select f.id into v_bad_family
  from public.families f
  left join public.family_memberships fm on fm.family_id = f.id
  group by f.id
  having count(*) filter (where fm.role = 'leader') <> 1
  limit 1;
  if v_bad_family is not null then
    raise exception 'FAMILY_LEADER_INVARIANT_FAILED: %', v_bad_family;
  end if;
end $;

-- Keep the denormalized family leader pointer aligned with the sole leader membership.
update public.families f
set leader_id = fm.user_id
from public.family_memberships fm
where fm.family_id = f.id and fm.role = 'leader'
  and f.leader_id is distinct from fm.user_id;

create unique index if not exists family_memberships_one_leader_per_family_uidx
  on public.family_memberships (family_id) where role = 'leader';

-- 3. Family Invites Table (shown directly in Messages / Chat box)
create table if not exists public.family_invites (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  inviter_id uuid not null references auth.users(id) on delete cascade,
  invitee_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'cancelled')),
  created_at timestamptz not null default now(),
  responded_at timestamptz
);

create index if not exists family_invites_invitee_idx on public.family_invites (invitee_id, status, created_at desc);
create index if not exists family_invites_family_idx on public.family_invites (family_id, status, created_at desc);

alter table public.family_invites enable row level security;
revoke all on public.family_invites from anon, authenticated;
grant select on public.family_invites to authenticated;

drop policy if exists family_invites_read on public.family_invites;
create policy family_invites_read on public.family_invites
  for select to authenticated
  using (
    invitee_id = auth.uid()
    or inviter_id = auth.uid()
    or exists (
      select 1 from public.family_memberships fm
      where fm.user_id = auth.uid() and fm.family_id = family_invites.family_id
    )
    or public.is_city_admin()
  );

-- 4. Storage bucket for family header backgrounds
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('family-banners', 'family-banners', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists family_banners_public_read on storage.objects;
create policy family_banners_public_read on storage.objects
  for select to public
  using (bucket_id = 'family-banners');

drop policy if exists family_banners_owner_insert on storage.objects;
create policy family_banners_owner_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'family-banners'
    and (storage.foldername(name))[1] is not null
    and exists (
      select 1 from public.family_memberships fm
      where fm.family_id::text = (storage.foldername(name))[1]
        and fm.user_id = (select auth.uid())
        and public.normalize_family_role(fm.role) = 'leader'
    )
  );

drop policy if exists family_banners_owner_update on storage.objects;
create policy family_banners_owner_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'family-banners'
    and exists (
      select 1 from public.family_memberships fm
      where fm.family_id::text = (storage.foldername(name))[1]
        and fm.user_id = (select auth.uid())
        and public.normalize_family_role(fm.role) = 'leader'
    )
  )
  with check (
    bucket_id = 'family-banners'
    and exists (
      select 1 from public.family_memberships fm
      where fm.family_id::text = (storage.foldername(name))[1]
        and fm.user_id = (select auth.uid())
        and public.normalize_family_role(fm.role) = 'leader'
    )
  );

drop policy if exists family_banners_owner_delete on storage.objects;
create policy family_banners_owner_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'family-banners'
    and exists (
      select 1 from public.family_memberships fm
      where fm.family_id::text = (storage.foldername(name))[1]
        and fm.user_id = (select auth.uid())
        and public.normalize_family_role(fm.role) = 'leader'
    )
  );

-- 5. RPC: Create Family (creator automatically becomes 'leader')
create or replace function public.create_family_v1(p_name text, p_motto text default '')
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_name text := trim(coalesce(p_name, ''));
  v_motto text := trim(coalesce(p_motto, ''));
  v_family_id uuid;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if char_length(v_name) < 3 or char_length(v_name) > 32 then raise exception 'INVALID_FAMILY_NAME'; end if;
  if exists (select 1 from public.family_memberships where user_id = v_user) then
    raise exception 'ALREADY_IN_FAMILY';
  end if;

  insert into public.families (name, leader_id, motto, created_by)
  values (v_name, v_user, left(v_motto, 120), v_user)
  returning id into v_family_id;

  insert into public.family_memberships (family_id, user_id, role)
  values (v_family_id, v_user, 'leader');

  update public.profiles set family_name = v_name where id = v_user;

  return jsonb_build_object('success', true, 'family_id', v_family_id, 'name', v_name, 'role', 'leader');
end;
$function$;
revoke all on function public.create_family_v1(text, text) from public, anon;
grant execute on function public.create_family_v1(text, text) to authenticated;

-- 6. RPC: Full Family Panel Bundle (family info + members w/ level, primary job, online/last_seen + pending invites)
create or replace function public.get_family_panel_bundle_v1()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_mem record;
  v_fam record;
  v_members jsonb := '[]'::jsonb;
  v_outgoing jsonb := '[]'::jsonb;
  v_incoming jsonb := '[]'::jsonb;
  v_has_presence boolean := false;
  v_has_career boolean := false;
  v_has_illegal boolean := false;
  v_has_stores boolean := false;
  v_has_taxi boolean := false;
  v_has_realtor boolean := false;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;

  -- Incoming pending invites (always returned even if user has no family yet)
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', fi.id,
    'family_id', fi.family_id,
    'family_name', f.name,
    'inviter_id', fi.inviter_id,
    'inviter_name', coalesce(p.username, 'PLAYER'),
    'created_at', fi.created_at
  ) order by fi.created_at desc), '[]'::jsonb)
  into v_incoming
  from public.family_invites fi
  join public.families f on f.id = fi.family_id
  left join public.profiles p on p.id = fi.inviter_id
  where fi.invitee_id = v_user and fi.status = 'pending';

  select family_id, role into v_mem
  from public.family_memberships
  where user_id = v_user
  limit 1;

  if not found then
    return jsonb_build_object('family', null, 'members', '[]'::jsonb, 'outgoing_invites', '[]'::jsonb, 'incoming_invites', v_incoming);
  end if;

  select id, name, coalesce(motto, '') as motto, header_bg_url, created_by
  into v_fam
  from public.families
  where id = v_mem.family_id;

  v_has_presence := exists (select 1 from information_schema.tables where table_schema='public' and table_name='player_presence');
  v_has_career := exists (select 1 from information_schema.tables where table_schema='public' and table_name='player_career_state');
  v_has_illegal := exists (select 1 from information_schema.tables where table_schema='public' and table_name='player_illegal_jobs');
  v_has_stores := exists (select 1 from information_schema.tables where table_schema='public' and table_name='player_store_jobs');
  v_has_taxi := exists (select 1 from information_schema.tables where table_schema='public' and table_name='player_taxi_companies');
  v_has_realtor := exists (select 1 from information_schema.tables where table_schema='public' and table_name='player_realtors');

  select coalesce(jsonb_agg(row_json order by role_rank asc, joined_at asc), '[]'::jsonb)
  into v_members
  from (
    select
      fm.user_id,
      case public.normalize_family_role(fm.role)
        when 'leader' then 1
        when 'counselor' then 2
        when 'official' then 3
        else 4
      end as role_rank,
      coalesce(fm.joined_at, now()) as joined_at,
      jsonb_build_object(
        'user_id', fm.user_id,
        'username', coalesce(pr.username, 'PLAYER'),
        'full_name', coalesce(nullif(trim(pr.full_name), ''), pr.username, 'PLAYER'),
        'avatar_url', pr.avatar_url,
        'level', coalesce(pr.level, 1),
        'role', public.normalize_family_role(fm.role),
        'is_online', coalesce(
          (case when v_has_presence then (
            select (pp.is_online = true and pp.last_seen_at > now() - interval '2 minutes')
            from public.player_presence pp where pp.user_id = fm.user_id
          ) else false end), false
        ),
        'last_seen_at', (
          case when v_has_presence then (
            select pp.last_seen_at from public.player_presence pp where pp.user_id = fm.user_id
          ) else null end
        ),
        'primary_job', coalesce(
          case when v_has_career then (
            select case c.career_id
              when 'police' then 'پلیس'
              when 'municipal' then 'شهرداری'
              when 'bank' then 'بانک'
              when 'hospital' then 'بیمارستان'
              else nullif(c.career_id, '')
            end
            from public.player_career_state c where c.user_id = fm.user_id
          ) else null end,
          case when v_has_illegal then (
            select case ij.job_type
              when 'thief' then 'سارق'
              when 'arms_dealer' then 'فروش اسلحه'
              when 'drug_smuggler' then 'فروش مواد مخدر'
              else null
            end
            from public.player_illegal_jobs ij where ij.user_id = fm.user_id and ij.status = 'active'
          ) else null end,
          case when v_has_stores then (
            select case s.store_type
              when 'gun_shop' then 'گان شاپ'
              when 'car_dealer' then 'نمایشگاه خودرو'
              else 'فروشگاه'
            end
            from public.player_store_jobs s where s.user_id = fm.user_id and s.status = 'active'
            order by s.created_at asc limit 1
          ) else null end,
          case when v_has_taxi then (
            select 'تاکسیرانی' from public.player_taxi_companies tc
            where tc.user_id = fm.user_id and tc.status = 'active' limit 1
          ) else null end,
          case when v_has_realtor then (
            select 'مشاور املاک' from public.player_realtors rl
            where rl.user_id = fm.user_id and rl.status = 'active' limit 1
          ) else null end,
          'بیکار'
        )
      ) as row_json
    from public.family_memberships fm
    left join public.profiles pr on pr.id = fm.user_id
    where fm.family_id = v_mem.family_id
  ) sub;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', fi.id,
    'invitee_id', fi.invitee_id,
    'invitee_name', coalesce(p.username, 'PLAYER'),
    'created_at', fi.created_at
  ) order by fi.created_at desc), '[]'::jsonb)
  into v_outgoing
  from public.family_invites fi
  left join public.profiles p on p.id = fi.invitee_id
  where fi.family_id = v_mem.family_id and fi.status = 'pending';

  return jsonb_build_object(
    'family', jsonb_build_object(
      'id', v_fam.id,
      'name', v_fam.name,
      'motto', v_fam.motto,
      'header_bg_url', v_fam.header_bg_url,
      'created_by', v_fam.created_by,
      'my_role', public.normalize_family_role(v_mem.role)
    ),
    'members', v_members,
    'outgoing_invites', v_outgoing,
    'incoming_invites', v_incoming
  );
end;
$function$;
revoke all on function public.get_family_panel_bundle_v1() from public, anon;
grant execute on function public.get_family_panel_bundle_v1() to authenticated;

-- 7. RPC: Get incoming family invites for Messages / Chat box
create or replace function public.get_my_family_invites_v1()
returns jsonb
language sql
security definer
set search_path = ''
as $function$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', fi.id,
    'family_id', fi.family_id,
    'family_name', f.name,
    'inviter_id', fi.inviter_id,
    'inviter_name', coalesce(p.username, 'PLAYER'),
    'created_at', fi.created_at
  ) order by fi.created_at desc), '[]'::jsonb)
  from public.family_invites fi
  join public.families f on f.id = fi.family_id
  left join public.profiles p on p.id = fi.inviter_id
  where fi.invitee_id = auth.uid() and fi.status = 'pending';
$function$;
revoke all on function public.get_my_family_invites_v1() from public, anon;
grant execute on function public.get_my_family_invites_v1() to authenticated;

-- 8. RPC: Update family motto (Leader only)
create or replace function public.update_family_motto_v1(p_motto text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_mem record;
  v_motto text := left(trim(coalesce(p_motto, '')), 120);
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  select family_id, role into v_mem from public.family_memberships where user_id = v_user limit 1;
  if not found then raise exception 'NOT_IN_FAMILY'; end if;
  if public.normalize_family_role(v_mem.role) <> 'leader' then
    raise exception 'LEADER_ONLY';
  end if;
  update public.families set motto = v_motto where id = v_mem.family_id;
  return jsonb_build_object('success', true, 'motto', v_motto);
end;
$function$;
revoke all on function public.update_family_motto_v1(text) from public, anon;
grant execute on function public.update_family_motto_v1(text) to authenticated;

-- 9. RPC: Update family header background URL (Leader only)
create or replace function public.update_family_header_bg_v1(p_header_bg_url text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_mem record;
  v_url text := nullif(trim(coalesce(p_header_bg_url, '')), '');
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  select family_id, role into v_mem from public.family_memberships where user_id = v_user limit 1;
  if not found then raise exception 'NOT_IN_FAMILY'; end if;
  if public.normalize_family_role(v_mem.role) <> 'leader' then
    raise exception 'LEADER_ONLY';
  end if;
  update public.families set header_bg_url = v_url where id = v_mem.family_id;
  return jsonb_build_object('success', true, 'header_bg_url', v_url);
end;
$function$;
revoke all on function public.update_family_header_bg_v1(text) from public, anon;
grant execute on function public.update_family_header_bg_v1(text) to authenticated;

-- 10. RPC: Send Family Invite by Username (appears in invitee's Messages / Chat box)
create or replace function public.send_family_invite_v1(p_username text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_mem record;
  v_target record;
  v_role text;
  v_invite_id uuid;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  select family_id, role into v_mem from public.family_memberships where user_id = v_user limit 1;
  if not found then raise exception 'NOT_IN_FAMILY'; end if;
  v_role := public.normalize_family_role(v_mem.role);
  if v_role not in ('leader', 'counselor') then
    raise exception 'INVITE_FORBIDDEN';
  end if;

  select id, username into v_target
  from public.profiles
  where lower(username) = lower(trim(coalesce(p_username, '')))
  limit 1;

  if not found then raise exception 'PLAYER_NOT_FOUND'; end if;
  if v_target.id = v_user then raise exception 'CANNOT_INVITE_SELF'; end if;
  if exists (select 1 from public.family_memberships where user_id = v_target.id and family_id = v_mem.family_id) then
    raise exception 'ALREADY_MEMBER';
  end if;
  if exists (select 1 from public.family_memberships where user_id = v_target.id) then
    raise exception 'PLAYER_IN_ANOTHER_FAMILY';
  end if;
  if exists (select 1 from public.family_invites where family_id = v_mem.family_id and invitee_id = v_target.id and status = 'pending') then
    raise exception 'INVITE_ALREADY_PENDING';
  end if;

  insert into public.family_invites (family_id, inviter_id, invitee_id, status)
  values (v_mem.family_id, v_user, v_target.id, 'pending')
  returning id into v_invite_id;

  return jsonb_build_object('success', true, 'invite_id', v_invite_id, 'invitee_name', v_target.username);
end;
$function$;
revoke all on function public.send_family_invite_v1(text) from public, anon;
grant execute on function public.send_family_invite_v1(text) to authenticated;

-- 11. RPC: Accept / Decline Family Invite (joins as 'unofficial' by default)
create or replace function public.respond_family_invite_v1(p_invite_id uuid, p_accept boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_inv public.family_invites%rowtype;
  v_fam_name text;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_inv from public.family_invites where id = p_invite_id for update;
  if not found or v_inv.invitee_id <> v_user or v_inv.status <> 'pending' then
    raise exception 'INVITE_NOT_FOUND';
  end if;

  if not coalesce(p_accept, false) then
    update public.family_invites set status = 'declined', responded_at = now() where id = p_invite_id;
    return jsonb_build_object('success', true, 'status', 'declined');
  end if;

  if exists (select 1 from public.family_memberships where user_id = v_user) then
    raise exception 'ALREADY_IN_FAMILY';
  end if;

  select name into v_fam_name from public.families where id = v_inv.family_id;

  -- Default role on join is ALWAYS 'unofficial' (عضو غیر رسمی)
  insert into public.family_memberships (family_id, user_id, role)
  values (v_inv.family_id, v_user, 'unofficial');

  update public.profiles set family_name = v_fam_name where id = v_user;
  update public.family_invites set status = 'accepted', responded_at = now() where id = p_invite_id;
  update public.family_invites set status = 'cancelled', responded_at = now()
    where invitee_id = v_user and status = 'pending' and id <> p_invite_id;

  return jsonb_build_object('success', true, 'status', 'accepted', 'family_id', v_inv.family_id, 'family_name', v_fam_name, 'role', 'unofficial');
end;
$function$;
revoke all on function public.respond_family_invite_v1(uuid, boolean) from public, anon;
grant execute on function public.respond_family_invite_v1(uuid, boolean) to authenticated;

-- 12. RPC: Leave Family (leader must transfer leadership if others remain)
create or replace function public.leave_family_v1()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_mem record;
  v_role text;
  v_others integer;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  select family_id, role into v_mem from public.family_memberships where user_id = v_user limit 1;
  if not found then raise exception 'NOT_IN_FAMILY'; end if;

  v_role := public.normalize_family_role(v_mem.role);
  select count(*) into v_others from public.family_memberships where family_id = v_mem.family_id and user_id <> v_user;

  if v_role = 'leader' and v_others > 0 then
    raise exception 'TRANSFER_LEADERSHIP_FIRST';
  end if;

  delete from public.family_memberships where family_id = v_mem.family_id and user_id = v_user;
  update public.profiles set family_name = null where id = v_user;

  if v_role = 'leader' and v_others = 0 then
    delete from public.families where id = v_mem.family_id;
  end if;

  return jsonb_build_object('success', true);
end;
$function$;
revoke all on function public.leave_family_v1() from public, anon;
grant execute on function public.leave_family_v1() to authenticated;

-- 13. RPC: Promote / Change Member Rank (strict hierarchy; only 1 leader; old leader becomes counselor)
create or replace function public.set_family_member_role_v1(p_target_user_id uuid, p_new_role text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_actor record;
  v_target record;
  v_actor_role text;
  v_target_role text;
  v_new text := lower(trim(coalesce(p_new_role, '')));
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if v_new not in ('leader', 'counselor', 'official', 'unofficial') then
    raise exception 'INVALID_ROLE';
  end if;

  select family_id, role into v_actor from public.family_memberships where user_id = v_user for update;
  if not found then raise exception 'NOT_IN_FAMILY'; end if;

  select family_id, role into v_target from public.family_memberships
  where user_id = p_target_user_id and family_id = v_actor.family_id for update;
  if not found then raise exception 'TARGET_NOT_IN_FAMILY'; end if;

  v_actor_role := public.normalize_family_role(v_actor.role);
  v_target_role := public.normalize_family_role(v_target.role);

  if v_actor_role = 'leader' then
    if p_target_user_id = v_user and v_new <> 'leader' then
      raise exception 'TRANSFER_LEADERSHIP_FIRST';
    end if;
    if v_new = 'leader' and p_target_user_id <> v_user then
      -- Atomic leadership transfer: previous leader becomes counselor!
      update public.family_memberships set role = 'counselor'
      where family_id = v_actor.family_id and user_id = v_user;
      update public.family_memberships set role = 'leader'
      where family_id = v_actor.family_id and user_id = p_target_user_id;
      update public.families set leader_id = p_target_user_id
      where id = v_actor.family_id;
    else
      update public.family_memberships set role = v_new
      where family_id = v_actor.family_id and user_id = p_target_user_id;
    end if;
    return jsonb_build_object('success', true, 'target_user_id', p_target_user_id, 'new_role', v_new);
  elsif v_actor_role = 'counselor' then
    -- Counselor can ONLY promote unofficial -> official
    if v_target_role = 'unofficial' and v_new = 'official' then
      update public.family_memberships set role = 'official'
      where family_id = v_actor.family_id and user_id = p_target_user_id;
      return jsonb_build_object('success', true, 'target_user_id', p_target_user_id, 'new_role', 'official');
    end if;
    raise exception 'FORBIDDEN_ROLE_CHANGE';
  else
    raise exception 'FORBIDDEN_ROLE_CHANGE';
  end if;
end;
$function$;
revoke all on function public.set_family_member_role_v1(uuid, text) from public, anon;
grant execute on function public.set_family_member_role_v1(uuid, text) to authenticated;

-- 14. RPC: Kick Member (strict hierarchy)
create or replace function public.kick_family_member_v1(p_target_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_actor record;
  v_target record;
  v_actor_role text;
  v_target_role text;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_target_user_id = v_user then raise exception 'CANNOT_KICK_SELF'; end if;

  select family_id, role into v_actor from public.family_memberships where user_id = v_user for update;
  if not found then raise exception 'NOT_IN_FAMILY'; end if;

  select family_id, role into v_target from public.family_memberships
  where user_id = p_target_user_id and family_id = v_actor.family_id for update;
  if not found then raise exception 'TARGET_NOT_IN_FAMILY'; end if;

  v_actor_role := public.normalize_family_role(v_actor.role);
  v_target_role := public.normalize_family_role(v_target.role);

  if v_target_role = 'leader' then
    raise exception 'CANNOT_KICK_LEADER';
  end if;

  if v_actor_role = 'leader' then
    null; -- leader can kick counselor, official, unofficial
  elsif v_actor_role = 'counselor' and v_target_role in ('official', 'unofficial') then
    null;
  elsif v_actor_role = 'official' and v_target_role = 'unofficial' then
    null;
  else
    raise exception 'FORBIDDEN_KICK';
  end if;

  delete from public.family_memberships where family_id = v_actor.family_id and user_id = p_target_user_id;
  update public.profiles set family_name = null where id = p_target_user_id;

  return jsonb_build_object('success', true, 'kicked_user_id', p_target_user_id);
end;
$function$;
revoke all on function public.kick_family_member_v1(uuid) from public, anon;
grant execute on function public.kick_family_member_v1(uuid) to authenticated;
