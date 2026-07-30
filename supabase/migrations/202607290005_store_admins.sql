begin;

create table public.store_admins (
  store_id uuid not null
    references public.stores (id) on delete cascade,
  user_id uuid not null
    references auth.users (id) on delete cascade,
  role text not null,
  status text not null default 'invited',
  created_by uuid
    references auth.users (id) on delete set null,
  created_at timestamptz not null default statement_timestamp(),
  updated_at timestamptz not null default statement_timestamp(),

  constraint store_admins_primary_key
    primary key (store_id, user_id),
  constraint store_admins_role_valid
    check (role in ('owner', 'manager', 'editor', 'viewer')),
  constraint store_admins_status_valid
    check (status in ('active', 'invited', 'disabled'))
);

comment on table public.store_admins is
  'Administrative authorization membership between an Auth user and a store.';

comment on column public.store_admins.role is
  'Authorization role within the store: owner, manager, editor or viewer.';

comment on column public.store_admins.status is
  'Lifecycle state of the administrative membership.';

comment on column public.store_admins.created_by is
  'Auth user that created or invited this administrative membership.';

-- Supports resolving all active stores for the current authenticated user.
create index store_admins_active_user_stores_idx
  on public.store_admins (user_id, store_id)
  where status = 'active';

alter table public.store_admins enable row level security;

-- Access remains denied until authorization helpers and administrative policies
-- are introduced in their dedicated migrations.
revoke all on table public.store_admins from anon;
revoke all on table public.store_admins from authenticated;

create trigger trg_store_admins_set_updated_at
before update on public.store_admins
for each row
execute function private.set_updated_at();

commit;

