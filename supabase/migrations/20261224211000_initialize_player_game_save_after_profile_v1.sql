-- Initialize a playable game save (and the wallet via its existing trigger)
-- whenever a player profile is created. This prevents owned-job tasks from
-- reaching complete_owned_job_task_v1 before player_wallets exists.

create or replace function private.initialize_player_game_save_after_profile_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  insert into public.game_saves (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$function$;

revoke all on function private.initialize_player_game_save_after_profile_insert() from public, anon, authenticated;

drop trigger if exists trg_initialize_player_game_save_after_profile_insert on public.profiles;
create trigger trg_initialize_player_game_save_after_profile_insert
after insert on public.profiles
for each row
execute function private.initialize_player_game_save_after_profile_insert();

-- Repair profiles created before this trigger existed. The existing
-- game_saves INSERT triggers provision the wallet and player progression rows.
insert into public.game_saves (user_id)
select p.id
from public.profiles p
left join public.game_saves gs on gs.user_id = p.id
where gs.user_id is null
on conflict (user_id) do nothing;
