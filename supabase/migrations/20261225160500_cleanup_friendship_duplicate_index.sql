-- Keep the new recipient index; the old addressee index was renamed with its column.
drop index if exists public.player_friendships_addressee_status_idx;
