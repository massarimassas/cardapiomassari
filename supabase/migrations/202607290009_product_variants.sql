begin;

-- Enables a composite foreign key that guarantees variants cannot reference a
-- product owned by another store.
alter table public.products
  add constraint products_store_id_id_unique
  unique (store_id, id);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null
    references public.stores (id) on delete restrict,
  product_id uuid not null,
  name text not null,
  price_cents integer not null,
  compare_at_price_cents integer,
  is_default boolean not null default false,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default statement_timestamp(),
  updated_at timestamptz not null default statement_timestamp(),

  constraint product_variants_store_product_foreign_key
    foreign key (store_id, product_id)
    references public.products (store_id, id)
    on delete restrict,
  constraint product_variants_name_not_blank
    check (btrim(name) <> ''),
  constraint product_variants_price_nonnegative
    check (price_cents >= 0),
  constraint product_variants_compare_at_price_valid
    check (
      compare_at_price_cents is null
      or compare_at_price_cents > price_cents
    ),
  constraint product_variants_sort_order_nonnegative
    check (sort_order >= 0)
);

comment on table public.product_variants is
  'Sellable presentation or size of a catalog product.';

comment on column public.product_variants.price_cents is
  'Current selling price in the store currency minor unit.';

comment on column public.product_variants.compare_at_price_cents is
  'Optional previous or reference price, which must exceed the current price.';

comment on column public.product_variants.is_default is
  'Whether this is the initially selected active variant for the product.';

comment on column public.product_variants.is_active is
  'Whether the variant is currently eligible for public selection.';

comment on column public.product_variants.sort_order is
  'Nonnegative display order within the product.';

-- Supports ordered administrative and public variant listings for a product.
create index product_variants_product_active_order_idx
  on public.product_variants (product_id, is_active, sort_order, id);

-- Prevents more than one active default variant for the same product.
create unique index product_variants_one_active_default_idx
  on public.product_variants (product_id)
  where is_default and is_active;

alter table public.product_variants enable row level security;

-- Access remains denied until public catalog and administrative policies are
-- introduced in their dedicated authorization migrations.
revoke all on table public.product_variants from anon;
revoke all on table public.product_variants from authenticated;

create trigger trg_product_variants_set_updated_at
before update on public.product_variants
for each row
execute function private.set_updated_at();

commit;
