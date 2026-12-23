-- Nexora City Profile Panel v1:
-- 1. Extend public.profiles with personal metadata, 6-digit bank account number, XP/level, avatar_url, and privacy toggles.
-- 2. Create player_certificates and player_job_history tables with strict privacy-aware RLS.
-- 3. Add avatars storage bucket with per-user write policies.
-- 4. Expose privacy-respecting get_public_player_profile_v1 RPC (never leaks email, Player ID, or hidden tabs).

alter table public.profiles
  add column if not exists full_name text,
  add column if not exists avatar_url text,
  add column if not exists bank_account_number text,
  add column if not exists character_age integer check (character_age is null or (character_age between 18 and 99)),
  add column if not exists character_gender text check (character_gender is null or character_gender in ('male', 'female', 'other')),
  add column if not exists xp integer not null default 0,
  add column if not exists level integer not null default 1,
  add column if not exists show_resume_public boolean not null default false,
  add column if not exists show_job_history_public boolean not null default false;

create unique index if not exists profiles_bank_account_number_uidx
  on public.profiles (bank_account_number)
  where bank_account_number is not null;

-- Helper: generate a unique 6-digit bank account number (100000-999999).
create or replace function public.generate_bank_account_number_v1()
returns text
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_candidate text;
  v_tries integer := 0;
begin
  loop
    v_tries := v_tries + 1;
    v_candidate := lpad((100000 + floor(random() * 900000)::integer)::text, 6, '0');
    if not exists (select 1 from public.profiles where bank_account_number = v_candidate) then
      return v_candidate;
    end if;
    if v_tries > 200 then
      raise exception 'BANK_ACCOUNT_NUMBER_EXHAUSTED';
    end if;
  end loop;
end;
$function$;

create or replace function public.ensure_profile_bank_account_v1()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if new.bank_account_number is null or new.bank_account_number !~ '^[0-9]{6}$' then
    new.bank_account_number := public.generate_bank_account_number_v1();
  end if;
  return new;
end;
$function$;

drop trigger if exists trg_profiles_bank_account on public.profiles;
create trigger trg_profiles_bank_account
  before insert or update on public.profiles
  for each row execute function public.ensure_profile_bank_account_v1();

-- Backfill existing profiles that do not yet have a 6-digit bank account number.
do $$
declare
  r record;
begin
  for r in select id from public.profiles where bank_account_number is null or bank_account_number !~ '^[0-9]{6}$' loop
    update public.profiles
    set bank_account_number = public.generate_bank_account_number_v1()
    where id = r.id;
  end loop;
end $$;

-- Player certificates (driver's license, weapon license, etc.)
create table if not exists public.player_certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  certificate_name text not null,
  issued_at timestamptz not null default now(),
  is_valid boolean not null default true
);

alter table public.player_certificates enable row level security;
revoke all on public.player_certificates from anon, authenticated;
grant select on public.player_certificates to authenticated;

drop policy if exists player_certificates_read_policy on public.player_certificates;
create policy player_certificates_read_policy on public.player_certificates
  for select to authenticated
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.profiles p
      where p.id = player_certificates.user_id
        and p.show_resume_public = true
    )
  );

-- Update player_degrees read policy (if table exists) to respect show_resume_public.
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'player_degrees') then
    execute 'drop policy if exists player_degrees_read_own on public.player_degrees';
    execute 'drop policy if exists player_degrees_read_policy on public.player_degrees';
    execute $pol$
      create policy player_degrees_read_policy on public.player_degrees
        for select to authenticated
        using (
          auth.uid() = user_id
          or exists (
            select 1 from public.profiles p
            where p.id = player_degrees.user_id
              and p.show_resume_public = true
          )
        )
    $pol$;
  end if;
end $$;

-- Player job history
create table if not exists public.player_job_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  job_id text not null,
  job_title text not null,
  job_icon text,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  last_level integer not null default 1 check (last_level between 1 and 3),
  end_reason text,
  is_current boolean not null default false
);

alter table public.player_job_history enable row level security;
revoke all on public.player_job_history from anon, authenticated;
grant select on public.player_job_history to authenticated;

drop policy if exists player_job_history_read_policy on public.player_job_history;
create policy player_job_history_read_policy on public.player_job_history
  for select to authenticated
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.profiles p
      where p.id = player_job_history.user_id
        and p.show_job_history_public = true
    )
  );

-- Allow authenticated users to update only their own profile display/privacy fields.
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Avatars storage bucket (public read, per-user upload/update/delete).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists avatars_public_read on storage.objects;
create policy avatars_public_read on storage.objects
  for select to public
  using (bucket_id = 'avatars');

drop policy if exists avatars_owner_insert on storage.objects;
create policy avatars_owner_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists avatars_owner_update on storage.objects;
create policy avatars_owner_update on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists avatars_owner_delete on storage.objects;
create policy avatars_owner_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- Privacy-respecting public profile RPC for viewing other players.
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
  v_degrees jsonb := '[]'::jsonb;
  v_certificates jsonb := '[]'::jsonb;
  v_jobs jsonb := '[]'::jsonb;
begin
  if v_viewer is null then raise exception 'AUTH_REQUIRED'; end if;
  select id, username, full_name, avatar_url, bank_account_number, character_age, character_gender,
         level, xp, created_at, show_resume_public, show_job_history_public
  into v_profile
  from public.profiles
  where id = p_target_user_id;

  if not found then return null; end if;
  v_is_self := (v_viewer = v_profile.id);

  if v_is_self or coalesce(v_profile.show_resume_public, false) then
    if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'player_degrees') then
      select coalesce(jsonb_agg(jsonb_build_object(
        'degree_code', d.degree_code,
        'issued_at', d.issued_at
      ) order by d.issued_at desc), '[]'::jsonb)
      into v_degrees
      from public.player_degrees d
      where d.user_id = v_profile.id;
    end if;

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

  if v_is_self or coalesce(v_profile.show_job_history_public, false) then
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

  return jsonb_build_object(
    'username', v_profile.username,
    'full_name', v_profile.full_name,
    'avatar_url', v_profile.avatar_url,
    'bank_account_number', case when v_is_self then v_profile.bank_account_number else null end,
    'character_age', v_profile.character_age,
    'character_gender', v_profile.character_gender,
    'level', coalesce(v_profile.level, 1),
    'xp', coalesce(v_profile.xp, 0),
    'created_at', v_profile.created_at,
    'show_resume_public', coalesce(v_profile.show_resume_public, false),
    'show_job_history_public', coalesce(v_profile.show_job_history_public, false),
    'degrees', v_degrees,
    'certificates', v_certificates,
    'job_history', v_jobs
  );
end;
$function$;

revoke all on function public.get_public_player_profile_v1(uuid) from public, anon;
grant execute on function public.get_public_player_profile_v1(uuid) to authenticated;
