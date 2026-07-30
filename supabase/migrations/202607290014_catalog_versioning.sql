begin;

create or replace function private.bump_catalog_version(
  target_store_id uuid
)
returns bigint
language sql
volatile
security definer
set search_path = ''
as $$
  update public.stores
  set catalog_version = catalog_version + 1
  where id = target_store_id
  returning catalog_version;
$$;

comment on function private.bump_catalog_version(uuid) is
  'Atomically increments and returns the public catalog invalidation version.';

revoke all on function private.bump_catalog_version(uuid) from public;
revoke all on function private.bump_catalog_version(uuid) from anon;
revoke all on function private.bump_catalog_version(uuid) from authenticated;

create or replace function private.bump_catalog_version_from_owned_row()
returns trigger
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  old_row jsonb := '{}'::jsonb;
  new_row jsonb := '{}'::jsonb;
  old_store_id uuid;
  new_store_id uuid;
  old_is_public boolean := false;
  new_is_public boolean := false;
begin
  if tg_op <> 'INSERT' then
    old_row := to_jsonb(old);
    old_store_id := (old_row ->> 'store_id')::uuid;
  end if;

  if tg_op <> 'DELETE' then
    new_row := to_jsonb(new);
    new_store_id := (new_row ->> 'store_id')::uuid;
  end if;

  if tg_table_name = 'products' then
    old_is_public := coalesce(old_row ->> 'status' = 'active', false);
    new_is_public := coalesce(new_row ->> 'status' = 'active', false);
  elsif old_row ? 'is_active' or new_row ? 'is_active' then
    old_is_public := coalesce((old_row ->> 'is_active')::boolean, false);
    new_is_public := coalesce((new_row ->> 'is_active')::boolean, false);
  else
    old_is_public := tg_op <> 'INSERT';
    new_is_public := tg_op <> 'DELETE';
  end if;

  if old_is_public and old_store_id is not null then
    perform private.bump_catalog_version(old_store_id);
  end if;

  if new_is_public
    and new_store_id is not null
    and (
      not old_is_public
      or new_store_id is distinct from old_store_id
    )
  then
    perform private.bump_catalog_version(new_store_id);
  end if;

  return null;
end;
$$;

comment on function private.bump_catalog_version_from_owned_row() is
  'Invalidates affected store catalogs after mutations of store-owned public data.';

revoke all on function private.bump_catalog_version_from_owned_row() from public;
revoke all on function private.bump_catalog_version_from_owned_row() from anon;
revoke all on function private.bump_catalog_version_from_owned_row() from authenticated;

create or replace function private.bump_catalog_version_from_store()
returns trigger
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  perform private.bump_catalog_version(new.id);
  return null;
end;
$$;

comment on function private.bump_catalog_version_from_store() is
  'Invalidates a store catalog after a public store identity field changes.';

revoke all on function private.bump_catalog_version_from_store() from public;
revoke all on function private.bump_catalog_version_from_store() from anon;
revoke all on function private.bump_catalog_version_from_store() from authenticated;

create trigger trg_stores_bump_catalog_version
after update of slug, name, status, timezone, currency on public.stores
for each row
when (
  old.slug is distinct from new.slug
  or old.name is distinct from new.name
  or old.status is distinct from new.status
  or old.timezone is distinct from new.timezone
  or old.currency is distinct from new.currency
)
execute function private.bump_catalog_version_from_store();

create trigger trg_store_settings_bump_catalog_version
after insert or delete or update of
  operation_mode,
  whatsapp_number,
  closed_message,
  minimum_order_cents,
  pickup_enabled,
  delivery_enabled,
  coverage_intro,
  address_text,
  latitude,
  longitude
on public.store_settings
for each row
execute function private.bump_catalog_version_from_owned_row();

create trigger trg_categories_bump_catalog_version
after insert or update or delete on public.categories
for each row
execute function private.bump_catalog_version_from_owned_row();

create trigger trg_products_bump_catalog_version
after insert or update or delete on public.products
for each row
execute function private.bump_catalog_version_from_owned_row();

create trigger trg_product_variants_bump_catalog_version
after insert or update or delete on public.product_variants
for each row
execute function private.bump_catalog_version_from_owned_row();

create trigger trg_modifier_groups_bump_catalog_version
after insert or update or delete on public.modifier_groups
for each row
execute function private.bump_catalog_version_from_owned_row();

create trigger trg_modifier_options_bump_catalog_version
after insert or update or delete on public.modifier_options
for each row
execute function private.bump_catalog_version_from_owned_row();

create trigger trg_product_modifier_groups_bump_catalog_version
after insert or update or delete on public.product_modifier_groups
for each row
execute function private.bump_catalog_version_from_owned_row();

create trigger trg_business_hours_bump_catalog_version
after insert or update or delete on public.business_hours
for each row
execute function private.bump_catalog_version_from_owned_row();

create trigger trg_delivery_zones_bump_catalog_version
after insert or update or delete on public.delivery_zones
for each row
execute function private.bump_catalog_version_from_owned_row();

commit;
