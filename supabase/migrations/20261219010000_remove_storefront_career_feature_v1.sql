-- Permanently remove the retired Storefront career registration endpoints.
-- This cleanup is additive: prior migration history is preserved in the database.
drop function if exists public.register_storefront_job_application_v1(text,uuid,text,text,uuid);
drop function if exists public.register_commercial_storefront_v1(text,uuid,text,text,uuid);
drop function if exists public.register_general_shop_v1(uuid,text,text);
drop function if exists public.register_gun_shop_v1();
