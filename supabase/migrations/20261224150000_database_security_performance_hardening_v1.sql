-- Nexora City: database security and performance hardening
-- Safe, additive/index-only changes. No player data is deleted or rewritten.

-- 1) Remove confirmed exact duplicate indexes (the surviving indexes are equivalent).
drop index if exists public.gun_shop_employee_one_active_shop_globally;
drop index if exists public.wallet_transactions_user_idempotency_uidx;

-- 2) Fix mutable search_path on the family-role normalization helper.
alter function public.normalize_family_role(text) set search_path = '';

-- 3) Consolidate duplicate permissive SELECT policies while preserving their OR semantics.
drop policy if exists bank_collateral_read_admin on public.bank_loan_collateral;
drop policy if exists bank_collateral_read_owner on public.bank_loan_collateral;
create policy bank_collateral_read_combined
  on public.bank_loan_collateral as permissive for select to authenticated
  using (owner_id = (select auth.uid()) or public.is_city_admin());

drop policy if exists bank_events_read_admin on public.bank_loan_events;
drop policy if exists bank_loan_events_read_borrower on public.bank_loan_events;
create policy bank_loan_events_read_combined
  on public.bank_loan_events as permissive for select to authenticated
  using (
    public.is_city_admin()
    or exists (
      select 1
      from public.bank_loans l
      where l.id = bank_loan_events.loan_id
        and l.borrower_id = (select auth.uid())
    )
  );

drop policy if exists bank_loans_read_admin on public.bank_loans;
drop policy if exists bank_loans_read_own on public.bank_loans;
create policy bank_loans_read_combined
  on public.bank_loans as permissive for select to authenticated
  using (borrower_id = (select auth.uid()) or public.is_city_admin());

drop policy if exists player_vehicles_read on public.player_vehicles;
drop policy if exists player_vehicles_read_bank_admin on public.player_vehicles;
create policy player_vehicles_read_combined
  on public.player_vehicles as permissive for select to authenticated
  using (owner_id = (select auth.uid()) or public.is_city_admin());

drop policy if exists profession_debt_entries_read_admin on public.profession_debt_entries;
drop policy if exists profession_debt_entries_read_own on public.profession_debt_entries;
create policy profession_debt_entries_read_combined
  on public.profession_debt_entries as permissive for select to authenticated
  using (user_id = (select auth.uid()) or public.is_city_admin());

drop policy if exists profession_debts_read_admin on public.profession_debts;
drop policy if exists profession_debts_read_own on public.profession_debts;
create policy profession_debts_read_combined
  on public.profession_debts as permissive for select to authenticated
  using (user_id = (select auth.uid()) or public.is_city_admin());

-- The public profile SELECT policy already has USING (true), so the own-row
-- SELECT policy is redundant and creates an unnecessary permissive-policy warning.
drop policy if exists "Players can read their own profile" on public.profiles;

-- 4) Convert row-by-row auth.uid() evaluation to a statement-level init plan.
-- Only policies that currently contain unwrapped auth.uid() are recreated.
do $$
declare
  p record;
  v_using text;
  v_check text;
begin
  for p in
    select *
    from pg_policies
    where schemaname = 'public'
      and 'authenticated' = any(roles)
      and (
        (coalesce(qual, '') ~* 'auth\.uid\(\)' and coalesce(qual, '') !~* 'select[[:space:]]+auth\.uid')
        or
        (coalesce(with_check, '') ~* 'auth\.uid\(\)' and coalesce(with_check, '') !~* 'select[[:space:]]+auth\.uid')
      )
  loop
    v_using := case
      when p.qual is null then ''
      else ' using (' || regexp_replace(p.qual, 'auth\.uid\(\)', '(select auth.uid())', 'gi') || ')'
    end;
    v_check := case
      when p.with_check is null then ''
      else ' with check (' || regexp_replace(p.with_check, 'auth\.uid\(\)', '(select auth.uid())', 'gi') || ')'
    end;

    execute format('drop policy %I on %I.%I', p.policyname, p.schemaname, p.tablename);
    execute format(
      'create policy %I on %I.%I as %s for %s to %s%s%s',
      p.policyname, p.schemaname, p.tablename,
      lower(p.permissive), p.cmd, array_to_string(p.roles, ', '),
      v_using, v_check
    );
  end loop;
end
$$;

-- 5) Add missing indexes for foreign keys in the application-owned public schema.
-- Supabase-managed auth/storage schemas are intentionally left untouched.
do $$
declare
  fk record;
  v_columns text;
  v_index_name text;
begin
  for fk in
    select c.oid, c.conrelid, c.conname, c.conkey,
           n.nspname, t.relname
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where c.contype = 'f'
      and n.nspname = 'public'
  loop
    if not exists (
      select 1
      from pg_index i
      where i.indrelid = fk.conrelid
        and i.indisvalid
        and i.indisready
        and i.indpred is null
        and i.indnkeyatts >= cardinality(fk.conkey)
        and (
          select array_agg(k.attnum order by k.ord)
          from unnest(i.indkey::smallint[]) with ordinality k(attnum, ord)
          where k.ord <= cardinality(fk.conkey)
        ) = fk.conkey
    ) then
      select string_agg(format('%I', a.attname), ', ' order by k.ord)
        into v_columns
      from unnest(fk.conkey) with ordinality k(attnum, ord)
      join pg_attribute a
        on a.attrelid = fk.conrelid and a.attnum = k.attnum;

      v_index_name :=
        left('idx_fk_' || fk.relname || '_' || fk.conname, 54)
        || '_' || substr(md5(fk.nspname || '.' || fk.relname || '.' || fk.conname), 1, 8);

      execute format(
        'create index if not exists %I on %I.%I (%s)',
        v_index_name, fk.nspname, fk.relname, v_columns
      );
    end if;
  end loop;
end
$$;
