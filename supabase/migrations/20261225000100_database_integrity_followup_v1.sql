-- Nexora City database integrity follow-up
-- Safe, additive indexes and hardened search_path for authenticated SECURITY DEFINER RPCs.

create index if not exists unit_ownership_history_from_user_created_idx
  on public.unit_ownership_history (from_user_id, created_at desc)
  where from_user_id is not null;

create index if not exists unit_ownership_history_to_user_created_idx
  on public.unit_ownership_history (to_user_id, created_at desc)
  where to_user_id is not null;

create index if not exists player_business_history_unit_ended_idx
  on public.player_business_history (unit_id, ended_at desc)
  where unit_id is not null;

-- Both function bodies schema-qualify application objects; an empty search_path
-- prevents object-shadowing through caller-controlled schemas.
alter function public.accept_family_join_request(uuid) set search_path = '';
alter function public.create_theft_alert(text, text, integer, integer) set search_path = '';
