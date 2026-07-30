begin;

create or replace function private.is_active_store_admin(
  target_store_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select auth.uid()) is not null
    and exists (
      select 1
      from public.store_admins as admin_membership
      where admin_membership.store_id = target_store_id
        and admin_membership.user_id = (select auth.uid())
        and admin_membership.status = 'active'
    );
$$;

comment on function private.is_active_store_admin(uuid) is
  'Returns whether the authenticated user has an active membership in the store.';

revoke all on function private.is_active_store_admin(uuid) from public;
revoke all on function private.is_active_store_admin(uuid) from anon;
revoke all on function private.is_active_store_admin(uuid) from authenticated;
grant execute on function private.is_active_store_admin(uuid) to authenticated;

create or replace function private.has_store_role(
  target_store_id uuid,
  allowed_roles text[]
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select auth.uid()) is not null
    and coalesce(cardinality(allowed_roles), 0) > 0
    and exists (
      select 1
      from public.store_admins as admin_membership
      where admin_membership.store_id = target_store_id
        and admin_membership.user_id = (select auth.uid())
        and admin_membership.status = 'active'
        and admin_membership.role = any (allowed_roles)
    );
$$;

comment on function private.has_store_role(uuid, text[]) is
  'Returns whether the authenticated user has an active allowed role in the store.';

revoke all on function private.has_store_role(uuid, text[]) from public;
revoke all on function private.has_store_role(uuid, text[]) from anon;
revoke all on function private.has_store_role(uuid, text[]) from authenticated;
grant execute on function private.has_store_role(uuid, text[]) to authenticated;

commit;

