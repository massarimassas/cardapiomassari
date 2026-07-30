begin;

create table public.product_modifier_groups (
  store_id uuid not null
    references public.stores (id) on delete restrict,
  product_id uuid not null,
  modifier_group_id uuid not null,
  min_selections_override integer,
  max_selections_override integer,
  sort_order integer not null default 0,
  created_at timestamptz not null default statement_timestamp(),
  updated_at timestamptz not null default statement_timestamp(),

  constraint product_modifier_groups_primary_key
    primary key (product_id, modifier_group_id),
  constraint product_modifier_groups_store_product_foreign_key
    foreign key (store_id, product_id)
    references public.products (store_id, id)
    on delete restrict,
  constraint product_modifier_groups_store_group_foreign_key
    foreign key (store_id, modifier_group_id)
    references public.modifier_groups (store_id, id)
    on delete restrict,
  constraint product_modifier_groups_min_override_valid
    check (
      min_selections_override is null
      or min_selections_override >= 0
    ),
  constraint product_modifier_groups_max_override_valid
    check (
      max_selections_override is null
      or max_selections_override > 0
    ),
  constraint product_modifier_groups_override_range_valid
    check (
      min_selections_override is null
      or max_selections_override is null
      or min_selections_override <= max_selections_override
    ),
  constraint product_modifier_groups_sort_order_nonnegative
    check (sort_order >= 0)
);

comment on table public.product_modifier_groups is
  'Reusable modifier group assignment to a product in the same store.';

comment on column public.product_modifier_groups.min_selections_override is
  'Optional product-specific minimum; null inherits the modifier group value.';

comment on column public.product_modifier_groups.max_selections_override is
  'Optional product-specific maximum; null inherits the modifier group value.';

comment on column public.product_modifier_groups.sort_order is
  'Nonnegative display order of modifier groups within the product.';

create index product_modifier_groups_product_order_idx
  on public.product_modifier_groups (product_id, sort_order, modifier_group_id);

alter table public.product_modifier_groups enable row level security;

-- Access remains denied until public catalog and administrative policies are
-- introduced in their dedicated authorization migrations.
revoke all on table public.product_modifier_groups from anon;
revoke all on table public.product_modifier_groups from authenticated;

create trigger trg_product_modifier_groups_set_updated_at
before update on public.product_modifier_groups
for each row
execute function private.set_updated_at();

commit;
