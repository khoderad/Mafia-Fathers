-- Remove player employment/career systems while preserving crime alerts and player assets.
update public.player_career_state
set career_id = null,
    career_rank = 0,
    secondary_career = null,
    next_pay_at = null,
    updated_at = now();

update public.game_saves
set save_data =
      (coalesce(save_data, '{}'::jsonb) - 'career' - 'secondaryCareer' - 'careerPayAt')
      || case
           when save_data->'activeJob'->>'regularJobId' is not null
             or save_data->'activeJob'->>'id' like 'job-%'
           then jsonb_build_object('activeJob', null)
           else '{}'::jsonb
         end
      || case when save_data->>'tab' = 'jobs' then jsonb_build_object('tab', 'city') else '{}'::jsonb end,
    updated_at = now()
where save_data ? 'career'
   or save_data ? 'secondaryCareer'
   or save_data ? 'careerPayAt'
   or save_data->'activeJob'->>'regularJobId' is not null
   or save_data->>'tab' = 'jobs';

drop function if exists public.confirm_player_career_wallet_v1(text, text, uuid);
drop function if exists public.claim_career_salary_wallet_v1(uuid);
drop function if exists public.start_regular_job_wallet_v1(text, uuid);
drop function if exists public.resolve_regular_job_wallet_v1(uuid, uuid);
drop function if exists public.get_active_regular_job_wallet_v1();
drop function if exists public.get_part_time_jobs_wallet_v1();
drop function if exists public.part_time_job_action_wallet_v1(text, text, text, uuid);
drop function if exists public.get_or_create_staff_task(text);
drop function if exists public.claim_job_task(uuid);
drop function if exists public.complete_job_task(uuid);
drop function if exists public.complete_job_task_wallet_v1(uuid, uuid);

drop table if exists public.player_part_time_task_claims;
drop table if exists public.player_part_time_jobs;
drop table if exists public.player_regular_job_operations;
