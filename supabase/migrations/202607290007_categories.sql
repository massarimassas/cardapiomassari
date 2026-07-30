begin;

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null
    references public.stores (id) on delete restrict,
  slug text not null,
  name text not null,
  description text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default statement_timestamp(),
  updated_at timestamptz not null default statement_timestamp(),

  constraint categories_store_slug_unique
    unique (store_id, slug),
  constraint categories_slug_normalized
    check (
      char_length(slug) between 1 and 63
      and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    ),
  constraint categories_name_not_blank
    check (btrim(name) <> ''),
  constraint categories_description_not_blank
    check (description is null or btrim(description) <> ''),
  constraint categories_sort_order_nonnegative
    check (sort_order >= 0)
);

comment on table public.categories is
  'Ordered category within a store public catalog.';

comment on column public.categories.store_id is
  'Store that owns the category. Store deletion is restricted while catalog data exists.';

comment on column public.categories.slug is
  'Normalized, URL-safe identifier unique within the owning store.';

comment on column public.categories.is_active is
  'Whether the category is eligible to appear in the public catalog.';

comment on column public.categories.sort_order is
  'Nonnegative display order within the store catalog.';

-- Supports the expected public catalog path: active categories ordered per store.
create index categories_active_store_order_idx
  on public.categories (store_id, sort_order, id)
  where is_active;

alter table public.categories enable row level security;

-- Access remains denied until public catalog and administrative policies are
-- introduced in their dedicated authorization migrations.
revoke all on table public.categories from anon;
revoke all on table public.categories from authenticated;

create trigger trg_categories_set_updated_at
before update on public.categories
for each row
execute function private.set_updated_at();

commit;
