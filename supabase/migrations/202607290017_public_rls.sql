begin;

revoke create on schema public from public;
grant usage on schema public to anon;
grant usage on schema public to authenticated;

alter default privileges in schema public
  revoke all on tables from anon;
alter default privileges in schema public
  revoke all on tables from authenticated;
alter default privileges in schema public
  revoke all on sequences from anon;
alter default privileges in schema public
  revoke all on sequences from authenticated;
alter default privileges in schema public
  revoke execute on functions from public;
alter default privileges in schema public
  revoke execute on functions from anon;
alter default privileges in schema public
  revoke execute on functions from authenticated;
alter default privileges in schema public
  grant all on tables to service_role;
alter default privileges in schema public
  grant all on sequences to service_role;
alter default privileges in schema public
  grant execute on functions to service_role;
alter default privileges in schema private
  grant execute on functions to service_role;

revoke all on table public.profiles from anon, authenticated;
revoke all on table public.stores from anon, authenticated;
revoke all on table public.store_settings from anon, authenticated;
revoke all on table public.store_admins from anon, authenticated;
revoke all on table public.categories from anon, authenticated;
revoke all on table public.products from anon, authenticated;
revoke all on table public.product_variants from anon, authenticated;
revoke all on table public.modifier_groups from anon, authenticated;
revoke all on table public.modifier_options from anon, authenticated;
revoke all on table public.product_modifier_groups from anon, authenticated;
revoke all on table public.business_hours from anon, authenticated;
revoke all on table public.delivery_zones from anon, authenticated;

alter table public.profiles enable row level security;
alter table public.stores enable row level security;
alter table public.store_settings enable row level security;
alter table public.store_admins enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.modifier_groups enable row level security;
alter table public.modifier_options enable row level security;
alter table public.product_modifier_groups enable row level security;
alter table public.business_hours enable row level security;
alter table public.delivery_zones enable row level security;

grant usage on schema public to service_role;
grant usage on schema private to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
grant execute on all functions in schema private to service_role;

revoke all on function public.get_public_catalog(text) from public;
revoke all on function public.get_public_catalog(text) from anon;
revoke all on function public.get_public_catalog(text) from authenticated;
grant execute on function public.get_public_catalog(text) to anon;
grant execute on function public.get_public_catalog(text) to authenticated;

commit;
