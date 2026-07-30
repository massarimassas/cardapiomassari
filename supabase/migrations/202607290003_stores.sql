begin;

create table public.stores (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  name text not null,
  legal_name text,
  status text not null default 'active',
  timezone text not null default 'America/Sao_Paulo',
  currency text not null default 'BRL',
  catalog_version bigint not null default 1,
  created_at timestamptz not null default statement_timestamp(),
  updated_at timestamptz not null default statement_timestamp(),

  constraint stores_slug_unique
    unique (slug),
  constraint stores_slug_normalized
    check (
      char_length(slug) between 3 and 63
      and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    ),
  constraint stores_name_not_blank
    check (btrim(name) <> ''),
  constraint stores_legal_name_not_blank
    check (legal_name is null or btrim(legal_name) <> ''),
  constraint stores_status_valid
    check (status in ('active', 'inactive')),
  constraint stores_timezone_supported
    check (timezone = 'America/Sao_Paulo'),
  constraint stores_currency_supported
    check (currency = 'BRL'),
  constraint stores_catalog_version_positive
    check (catalog_version > 0)
);

comment on table public.stores is
  'Root ownership entity for Massari catalog and operational data.';

comment on column public.stores.slug is
  'Normalized, URL-safe public store identifier.';

comment on column public.stores.status is
  'Structural availability of the store record: active or inactive.';

comment on column public.stores.timezone is
  'IANA timezone used to evaluate schedules and present local dates.';

comment on column public.stores.currency is
  'ISO 4217 currency code. The initial operational scope supports BRL.';

comment on column public.stores.catalog_version is
  'Monotonically increasing version of data that affects the public catalog.';

alter table public.stores enable row level security;

-- Access remains denied until public catalog and administrative policies are
-- introduced in their dedicated authorization migrations.
revoke all on table public.stores from anon;
revoke all on table public.stores from authenticated;

create trigger trg_stores_set_updated_at
before update on public.stores
for each row
execute function private.set_updated_at();

commit;
