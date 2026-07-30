begin;

-- Enables a composite foreign key that guarantees products cannot reference a
-- category owned by another store.
alter table public.categories
  add constraint categories_store_id_id_unique
  unique (store_id, id);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null
    references public.stores (id) on delete restrict,
  category_id uuid not null,
  slug text not null,
  name text not null,
  description text,
  status text not null default 'draft',
  base_price_cents integer,
  image_path text,
  sort_order integer not null default 0,
  created_at timestamptz not null default statement_timestamp(),
  updated_at timestamptz not null default statement_timestamp(),

  constraint products_store_category_foreign_key
    foreign key (store_id, category_id)
    references public.categories (store_id, id)
    on delete restrict,
  constraint products_store_slug_unique
    unique (store_id, slug),
  constraint products_slug_normalized
    check (
      char_length(slug) between 1 and 63
      and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    ),
  constraint products_name_not_blank
    check (btrim(name) <> ''),
  constraint products_description_not_blank
    check (description is null or btrim(description) <> ''),
  constraint products_status_valid
    check (status in ('draft', 'active', 'paused', 'hidden', 'archived')),
  constraint products_base_price_nonnegative
    check (base_price_cents is null or base_price_cents >= 0),
  constraint products_image_path_not_blank
    check (image_path is null or btrim(image_path) <> ''),
  constraint products_sort_order_nonnegative
    check (sort_order >= 0)
);

comment on table public.products is
  'Catalog product owned by a store and grouped in one of that store categories.';

comment on column public.products.status is
  'Product lifecycle state: draft, active, paused, hidden or archived.';

comment on column public.products.base_price_cents is
  'Optional direct price in minor currency units. Variant prices are modeled separately.';

comment on column public.products.image_path is
  'Storage object path only; public or signed URLs are resolved outside this table.';

comment on column public.products.sort_order is
  'Nonnegative display order within the product category.';

-- Supports administrative listings filtered by store, category and lifecycle state.
create index products_store_category_status_order_idx
  on public.products (store_id, category_id, status, sort_order, id);

-- Supports the dominant public catalog path without indexing unpublished rows.
create index products_active_store_category_order_idx
  on public.products (store_id, category_id, sort_order, id)
  where status = 'active';

alter table public.products enable row level security;

-- Access remains denied until public catalog and administrative policies are
-- introduced in their dedicated authorization migrations.
revoke all on table public.products from anon;
revoke all on table public.products from authenticated;

create trigger trg_products_set_updated_at
before update on public.products
for each row
execute function private.set_updated_at();

commit;
