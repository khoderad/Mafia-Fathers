-- Nexora City: unified owned-job XP progression (all task-based professions)
-- Level 1: +25 XP/task, cumulative cap 250
-- Level 2: +35 XP/task, cumulative cap 550
-- Level 3: +40 XP/task, cumulative cap 800
-- Translate existing progress to the new cumulative scale without resetting levels/history.

update public.player_job_task_state
set xp = case level
  when 1 then least(250, round(xp * 2.5)::integer)
  when 2 then least(550, 250 + round(greatest(0, xp - 100) * 3)::integer)
  else least(800, 550 + round(greatest(0, xp - 200) * 1.6)::integer)
end
where job_key in ('police', 'municipal', 'bank', 'hospital', 'thief', 'arms_dealer', 'drug_smuggler');

create or replace function public.complete_owned_job_task_v1(
  p_job_key text,
  p_task_key text,
  p_reward bigint,
  p_risk_percent integer,
  p_request_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_state public.player_job_task_state%rowtype;
  v_wallet public.player_wallets%rowtype;
  v_cooldown interval;
  v_new_bal bigint;
  v_xp integer;
  v_lvl smallint;
  v_final_risk numeric;
  v_weapon public.player_weapons%rowtype;
  v_has_taxi_family boolean := false;
  v_arrested boolean := false;
  v_roll numeric;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_reward < 0 or p_reward > 50000 then raise exception 'INVALID_REWARD'; end if;

  -- Bank & Municipality are closed during night hours (Tehran 19:00-06:00).
  if p_job_key in ('bank', 'municipal') and public.is_nexora_night() then
    raise exception 'CLOSED_AT_NIGHT';
  end if;

  v_cooldown := case when p_job_key = 'drug_smuggler' then interval '12 hours' else interval '6 hours' end;

  insert into public.player_job_task_state (user_id, job_key) values (v_user, p_job_key)
  on conflict (user_id, job_key) do nothing;

  select * into v_state from public.player_job_task_state
  where user_id = v_user and job_key = p_job_key for update;

  if v_state.next_task_at is not null and v_state.next_task_at > now() then
    raise exception 'TASK_COOLDOWN_ACTIVE';
  end if;

  v_final_risk := greatest(0, least(95, coalesce(p_risk_percent, 0)));

  -- Thief / Arms weapon durability & risk modifier + family taxi synergy
  if p_job_key in ('thief', 'arms_dealer', 'drug_smuggler') then
    if p_job_key = 'thief' then
      select * into v_weapon from public.player_weapons
      where owner_id = v_user and uses_remaining > 0
      order by case when source = 'black_market' then 0 else 1 end, created_at desc
      limit 1 for update;

      if found then
        if v_weapon.source = 'black_market' then
          v_final_risk := v_final_risk / 3.0;
        else
          v_final_risk := least(95, v_final_risk * 2.5);
        end if;
        update public.player_weapons set uses_remaining = uses_remaining - 1 where id = v_weapon.id;
      end if;
    end if;

    -- Family synergy: Arms dealer in a family with a taxi company owner => -10% arrest risk
    if p_job_key = 'arms_dealer' then
      select exists (
        select 1 from public.family_memberships fm1
        join public.family_memberships fm2 on fm2.family_id = fm1.family_id and fm2.user_id <> fm1.user_id
        join public.player_taxi_companies tc on tc.user_id = fm2.user_id and tc.status = 'active'
        where fm1.user_id = v_user
      ) into v_has_taxi_family;
      if v_has_taxi_family then
        v_final_risk := greatest(0, v_final_risk - 10);
      end if;
    end if;

    if v_final_risk > 0 then
      v_roll := random() * 100.0;
      v_arrested := v_roll < v_final_risk;
    end if;
  end if;

  if v_arrested then
    update public.player_career_state
    set criminal_record = true,
        last_arrested_at = now(),
        career_id = case when career_id in ('hospital','police','municipal','bank') then null else career_id end,
        updated_at = now()
    where user_id = v_user;

    update public.player_job_task_state
    set last_task_key = p_task_key, last_task_at = now(), next_task_at = now() + v_cooldown
    where user_id = v_user and job_key = p_job_key;

    return jsonb_build_object(
      'success', true,
      'arrested', true,
      'reward', 0,
      'risk_applied', round(v_final_risk, 1),
      'next_task_at', now() + v_cooldown
    );
  end if;

  select * into v_wallet from public.player_wallets where user_id = v_user for update;
  if not found then raise exception 'WALLET_NOT_FOUND'; end if;
  v_new_bal := v_wallet.balance + p_reward;
  update public.player_wallets set balance = v_new_bal, updated_at = now() where user_id = v_user;

  -- XP is cumulative across levels: 250 / 550 / 800.
  -- Each completed task awards XP based on the player's current level.
  v_xp := least(
    case v_state.level when 1 then 250 when 2 then 550 else 800 end,
    v_state.xp + case v_state.level when 1 then 25 when 2 then 35 else 40 end
  );
  v_lvl := case when v_xp >= 550 then 3 when v_xp >= 250 then 2 else 1 end;

  update public.player_job_task_state
  set xp = v_xp,
      level = greatest(v_state.level, v_lvl),
      tasks_completed = v_state.tasks_completed + 1,
      last_task_key = p_task_key,
      last_task_at = now(),
      next_task_at = now() + v_cooldown
  where user_id = v_user and job_key = p_job_key;

  insert into public.wallet_transactions (user_id, transaction_type, amount, balance_after, idempotency_key, reference_type, reference_id, metadata)
  values (v_user, 'job_task_reward', p_reward, v_new_bal, p_request_id::text, 'owned_job_task', p_job_key,
    jsonb_build_object('task_key', p_task_key, 'level', v_lvl));

  return jsonb_build_object(
    'success', true,
    'arrested', false,
    'reward', p_reward,
    'balance', v_new_bal,
    'level', greatest(v_state.level, v_lvl),
    'xp', v_xp,
    'risk_applied', round(v_final_risk, 1),
    'next_task_at', now() + v_cooldown
  );
end;
$function$;
revoke all on function public.complete_owned_job_task_v1(text, text, bigint, integer, uuid) from public, anon;
grant execute on function public.complete_owned_job_task_v1(text, text, bigint, integer, uuid) to authenticated;
