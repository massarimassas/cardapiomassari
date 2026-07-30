begin;

create table public.modifier_groups (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null
    references public.stores (id) on delete restrict,
  name text not null,
  description text,
  min_selections integer not null default 0,
  max_selections integer not null default 1,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default statement_timestamp(),
  updated_at timestamptz not null default statement_timestamp(),

  constraint modifier_groups_name_not_blank
    check (btrim(name) <> ''),
  constraint modifier_groups_description_not_blank
    check (description is null or btrim(description) <> ''),
  constraint modifier_groups_selection_range_valid
    check (
      min_selections >= 0
      and max_selections > 0
      and min_selections <= max_selections
    ),
  constraint modifier_groups_sort_order_nonnegative
    check (sort_order >= 0),
  constraint modifier_groups_store_id_id_unique
    unique (store_id, id)
);

comment on table public.modifier_groups is
  'Reusable set of modifier choices owned by a store.';

comment on column public.modifier_groups.min_selections is
  'Minimum number of selections. A value greater than zero makes the group required.';

comment on column public.modifier_groups.max_selections is
  'Maximum number of selections allowed from the group.';

comment on column public.modifier_groups.is_active is
  'Whether the group is eligible for use in the public catalog.';

comment on column public.modifier_groups.sort_order is
  'Default nonnegative display order for administrative listings.';

create index modifier_groups_active_store_order_idx
  on public.modifier_groups (store_id, sort_order, id)
  where is_active;

alter table public.modifier_groups enable row level security;

revoke all on table public.modifier_groups from anon;
revoke all on table public.modifier_groups from authenticated;

create trigger trg_modifier_groups_set_updated_at
before update on public.modifier_groups
for each row
execute function private.set_updated_at();

create table public.modifier_options (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null
    references public.stores (id) on delete restrict,
  modifier_group_id uuid not null,
  name text not null,
  price_delta_cents integer not null default 0,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default statement_timestamp(),
  updated_at timestamptz not null default statement_timestamp(),

  constraint modifier_options_store_group_foreign_key
    foreign key (store_id, modifier_group_id)
    references public.modifier_groups (store_id, id)
    on delete restrict,
  constraint modifier_options_name_not_blank
    check (btrim(name) <> ''),
  constraint modifier_options_price_delta_nonnegative
    check (price_delta_cents >= 0),
  constraint modifier_options_sort_order_nonnegative
    check (sort_order >= 0)
);

comment on table public.modifier_options is
  'Selectable option and price increment within a reusable modifier group.';

comment on column public.modifier_options.price_delta_cents is
  'Nonnegative price increment in the store currency minor unit.';

comment on column public.modifier_options.is_active is
  'Whether the option is currently eligible for public selection.';

comment on column public.modifier_options.sort_order is
  'Nonnegative display order within the modifier group.';

create index modifier_options_group_active_order_idx
  on public.modifier_options (modifier_group_id, is_active, sort_order, id);

alter table public.modifier_options enable row level security;

-- Access remains denied until public catalog and administrative policies are
-- introduced in their dedicated authorization migrations.
revoke all on table public.modifier_options from anon;
revoke all on table public.modifier_options from authenticated;

create trigger trg_modifier_options_set_updated_at
before update on public.modifier_options
for each row
execute function private.set_updated_at();

commit;
