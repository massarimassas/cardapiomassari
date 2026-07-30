begin;

create or replace function private.set_store_settings_updated_by()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null then
    new.updated_by := (select auth.uid());
  end if;

  return new;
end;
$$;

comment on function private.set_store_settings_updated_by() is
  'Records the authenticated user responsible for a store settings update.';

revoke all on function private.set_store_settings_updated_by() from public;
revoke all on function private.set_store_settings_updated_by() from anon;
revoke all on function private.set_store_settings_updated_by() from authenticated;

create trigger trg_store_settings_set_updated_by
before update on public.store_settings
for each row
execute function private.set_store_settings_updated_by();

create or replace function private.set_store_admin_created_by()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null then
    new.created_by := (select auth.uid());
  end if;

  return new;
end;
$$;

comment on function private.set_store_admin_created_by() is
  'Records the authenticated owner that creates an administrative membership.';

revoke all on function private.set_store_admin_created_by() from public;
revoke all on function private.set_store_admin_created_by() from anon;
revoke all on function private.set_store_admin_created_by() from authenticated;

create trigger trg_store_admins_set_created_by
before insert on public.store_admins
for each row
execute function private.set_store_admin_created_by();

grant select on table public.profiles to authenticated;
grant insert (id, full_name, avatar_path)
  on table public.profiles to authenticated;
grant update (full_name, avatar_path)
  on table public.profiles to authenticated;

create policy profiles_admin_select
on public.profiles
for select
to authenticated
using (
  id = (select auth.uid())
  or exists (
    select 1
    from public.store_admins as target_membership
    where target_membership.user_id = profiles.id
      and private.has_store_role(
        target_membership.store_id,
        array['owner']
      )
  )
);

create policy profiles_self_insert
on public.profiles
for insert
to authenticated
with check (id = (select auth.uid()));

create policy profiles_self_update
on public.profiles
for update
to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

grant select on table public.stores to authenticated;
grant update (slug, name, legal_name, status)
  on table public.stores to authenticated;

create policy stores_admin_select
on public.stores
for select
to authenticated
using (private.is_active_store_admin(id));

create policy stores_owner_update
on public.stores
for update
to authenticated
using (private.has_store_role(id, array['owner']))
with check (private.has_store_role(id, array['owner']));

grant select on table public.store_settings to authenticated;
grant update (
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
)
on table public.store_settings to authenticated;

create policy store_settings_admin_select
on public.store_settings
for select
to authenticated
using (private.is_active_store_admin(store_id));

create policy store_settings_manager_update
on public.store_settings
for update
to authenticated
using (
  private.has_store_role(store_id, array['owner', 'manager'])
)
with check (
  private.has_store_role(store_id, array['owner', 'manager'])
);

grant select on table public.store_admins to authenticated;
grant insert (store_id, user_id, role, status)
  on table public.store_admins to authenticated;
grant update (role, status)
  on table public.store_admins to authenticated;
grant delete on table public.store_admins to authenticated;

create policy store_admins_self_or_owner_select
on public.store_admins
for select
to authenticated
using (
  user_id = (select auth.uid())
  or private.has_store_role(store_id, array['owner'])
);

create policy store_admins_owner_insert
on public.store_admins
for insert
to authenticated
with check (
  private.has_store_role(store_id, array['owner'])
);

create policy store_admins_owner_update
on public.store_admins
for update
to authenticated
using (
  private.has_store_role(store_id, array['owner'])
  and not (role = 'owner' and status = 'active')
)
with check (
  private.has_store_role(store_id, array['owner'])
);

create policy store_admins_owner_delete
on public.store_admins
for delete
to authenticated
using (
  private.has_store_role(store_id, array['owner'])
  and not (role = 'owner' and status = 'active')
);

grant select on table
  public.categories,
  public.products,
  public.product_variants,
  public.modifier_groups,
  public.modifier_options,
  public.product_modifier_groups
to authenticated;

grant insert (store_id, slug, name, description, is_active, sort_order)
  on table public.categories to authenticated;
grant update (slug, name, description, is_active, sort_order)
  on table public.categories to authenticated;
grant delete on table public.categories to authenticated;

create policy categories_admin_select
on public.categories
for select
to authenticated
using (private.is_active_store_admin(store_id));

create policy categories_editor_all
on public.categories
for all
to authenticated
using (
  private.has_store_role(store_id, array['owner', 'manager', 'editor'])
)
with check (
  private.has_store_role(store_id, array['owner', 'manager', 'editor'])
);

grant insert (
  store_id,
  category_id,
  slug,
  name,
  description,
  status,
  base_price_cents,
  image_path,
  sort_order
)
on table public.products to authenticated;
grant update (
  category_id,
  slug,
  name,
  description,
  status,
  base_price_cents,
  image_path,
  sort_order
)
on table public.products to authenticated;
grant delete on table public.products to authenticated;

create policy products_admin_select
on public.products
for select
to authenticated
using (private.is_active_store_admin(store_id));

create policy products_editor_all
on public.products
for all
to authenticated
using (
  private.has_store_role(store_id, array['owner', 'manager', 'editor'])
)
with check (
  private.has_store_role(store_id, array['owner', 'manager', 'editor'])
);

grant insert (
  store_id,
  product_id,
  name,
  price_cents,
  compare_at_price_cents,
  is_default,
  is_active,
  sort_order
)
on table public.product_variants to authenticated;
grant update (
  name,
  price_cents,
  compare_at_price_cents,
  is_default,
  is_active,
  sort_order
)
on table public.product_variants to authenticated;
grant delete on table public.product_variants to authenticated;

create policy product_variants_admin_select
on public.product_variants
for select
to authenticated
using (private.is_active_store_admin(store_id));

create policy product_variants_editor_all
on public.product_variants
for all
to authenticated
using (
  private.has_store_role(store_id, array['owner', 'manager', 'editor'])
)
with check (
  private.has_store_role(store_id, array['owner', 'manager', 'editor'])
);

grant insert (
  store_id,
  name,
  description,
  min_selections,
  max_selections,
  is_active,
  sort_order
)
on table public.modifier_groups to authenticated;
grant update (
  name,
  description,
  min_selections,
  max_selections,
  is_active,
  sort_order
)
on table public.modifier_groups to authenticated;
grant delete on table public.modifier_groups to authenticated;

create policy modifier_groups_admin_select
on public.modifier_groups
for select
to authenticated
using (private.is_active_store_admin(store_id));

create policy modifier_groups_editor_all
on public.modifier_groups
for all
to authenticated
using (
  private.has_store_role(store_id, array['owner', 'manager', 'editor'])
)
with check (
  private.has_store_role(store_id, array['owner', 'manager', 'editor'])
);

grant insert (
  store_id,
  modifier_group_id,
  name,
  price_delta_cents,
  is_active,
  sort_order
)
on table public.modifier_options to authenticated;
grant update (
  name,
  price_delta_cents,
  is_active,
  sort_order
)
on table public.modifier_options to authenticated;
grant delete on table public.modifier_options to authenticated;

create policy modifier_options_admin_select
on public.modifier_options
for select
to authenticated
using (private.is_active_store_admin(store_id));

create policy modifier_options_editor_all
on public.modifier_options
for all
to authenticated
using (
  private.has_store_role(store_id, array['owner', 'manager', 'editor'])
)
with check (
  private.has_store_role(store_id, array['owner', 'manager', 'editor'])
);

grant insert (
  store_id,
  product_id,
  modifier_group_id,
  min_selections_override,
  max_selections_override,
  sort_order
)
on table public.product_modifier_groups to authenticated;
grant update (
  min_selections_override,
  max_selections_override,
  sort_order
)
on table public.product_modifier_groups to authenticated;
grant delete on table public.product_modifier_groups to authenticated;

create policy product_modifier_groups_admin_select
on public.product_modifier_groups
for select
to authenticated
using (private.is_active_store_admin(store_id));

create policy product_modifier_groups_editor_all
on public.product_modifier_groups
for all
to authenticated
using (
  private.has_store_role(store_id, array['owner', 'manager', 'editor'])
)
with check (
  private.has_store_role(store_id, array['owner', 'manager', 'editor'])
);

grant select on table
  public.business_hours,
  public.delivery_zones
to authenticated;

grant insert (
  store_id,
  day_of_week,
  opens_at,
  closes_at,
  closes_next_day,
  is_active
)
on table public.business_hours to authenticated;
grant update (
  day_of_week,
  opens_at,
  closes_at,
  closes_next_day,
  is_active
)
on table public.business_hours to authenticated;
grant delete on table public.business_hours to authenticated;

create policy business_hours_admin_select
on public.business_hours
for select
to authenticated
using (private.is_active_store_admin(store_id));

create policy business_hours_manager_all
on public.business_hours
for all
to authenticated
using (
  private.has_store_role(store_id, array['owner', 'manager'])
)
with check (
  private.has_store_role(store_id, array['owner', 'manager'])
);

grant insert (
  store_id,
  slug,
  name,
  description,
  delivery_fee_cents,
  minimum_order_cents_override,
  estimated_delivery_min_minutes,
  estimated_delivery_max_minutes,
  is_active,
  sort_order
)
on table public.delivery_zones to authenticated;
grant update (
  slug,
  name,
  description,
  delivery_fee_cents,
  minimum_order_cents_override,
  estimated_delivery_min_minutes,
  estimated_delivery_max_minutes,
  is_active,
  sort_order
)
on table public.delivery_zones to authenticated;
grant delete on table public.delivery_zones to authenticated;

create policy delivery_zones_admin_select
on public.delivery_zones
for select
to authenticated
using (private.is_active_store_admin(store_id));

create policy delivery_zones_manager_all
on public.delivery_zones
for all
to authenticated
using (
  private.has_store_role(store_id, array['owner', 'manager'])
)
with check (
  private.has_store_role(store_id, array['owner', 'manager'])
);

commit;
