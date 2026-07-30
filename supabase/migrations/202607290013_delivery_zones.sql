begin;

-- Standardizes the existing global minimum order to the monetary convention
-- adopted by the rest of the domain.
alter table public.store_settings
  rename column minimum_order_amount to minimum_order_cents;

alter table public.store_settings
  alter column minimum_order_cents drop default,
  alter column minimum_order_cents type integer
    using round(minimum_order_cents * 100)::integer,
  alter column minimum_order_cents set default 0;

comment on column public.store_settings.minimum_order_cents is
  'Global minimum order in the store currency minor unit.';

create table public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null
    references public.stores (id) on delete restrict,
  slug text not null,
  name text not null,
  description text,
  delivery_fee_cents integer not null default 0,
  minimum_order_cents_override integer,
  estimated_delivery_min_minutes integer,
  estimated_delivery_max_minutes integer,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default statement_timestamp(),
  updated_at timestamptz not null default statement_timestamp(),

  constraint delivery_zones_store_slug_unique
    unique (store_id, slug),
  constraint delivery_zones_slug_normalized
    check (
      char_length(slug) between 1 and 63
      and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    ),
  constraint delivery_zones_name_not_blank
    check (btrim(name) <> ''),
  constraint delivery_zones_description_not_blank
    check (description is null or btrim(description) <> ''),
  constraint delivery_zones_fee_nonnegative
    check (delivery_fee_cents >= 0),
  constraint delivery_zones_minimum_order_override_nonnegative
    check (
      minimum_order_cents_override is null
      or minimum_order_cents_override >= 0
    ),
  constraint delivery_zones_estimate_complete
    check (
      (
        estimated_delivery_min_minutes is null
        and estimated_delivery_max_minutes is null
      )
      or (
        estimated_delivery_min_minutes is not null
        and estimated_delivery_max_minutes is not null
      )
    ),
  constraint delivery_zones_estimate_valid
    check (
      estimated_delivery_min_minutes is null
      or (
        estimated_delivery_min_minutes > 0
        and estimated_delivery_max_minutes >= estimated_delivery_min_minutes
      )
    ),
  constraint delivery_zones_sort_order_nonnegative
    check (sort_order >= 0)
);

comment on table public.delivery_zones is
  'Commercial delivery region with its own fee, minimum override and estimate.';

comment on column public.delivery_zones.slug is
  'Normalized, URL-safe identifier unique within the owning store.';

comment on column public.delivery_zones.delivery_fee_cents is
  'Delivery fee in the store currency minor unit.';

comment on column public.delivery_zones.minimum_order_cents_override is
  'Optional zone minimum; null inherits store_settings.minimum_order_cents.';

comment on column public.delivery_zones.estimated_delivery_min_minutes is
  'Optional lower bound of the estimated delivery time.';

comment on column public.delivery_zones.estimated_delivery_max_minutes is
  'Optional upper bound of the estimated delivery time.';

comment on column public.delivery_zones.is_active is
  'Whether the zone is currently eligible for public selection.';

comment on column public.delivery_zones.sort_order is
  'Nonnegative display order within the store delivery zones.';

create index delivery_zones_active_store_order_idx
  on public.delivery_zones (store_id, sort_order, id)
  where is_active;

alter table public.delivery_zones enable row level security;

-- Access remains denied until public catalog and administrative policies are
-- introduced in their dedicated authorization migrations.
revoke all on table public.delivery_zones from anon;
revoke all on table public.delivery_zones from authenticated;

create trigger trg_delivery_zones_set_updated_at
before update on public.delivery_zones
for each row
execute function private.set_updated_at();

commit;
