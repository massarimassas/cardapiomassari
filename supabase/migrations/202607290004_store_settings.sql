begin;

create table public.store_settings (
  store_id uuid primary key
    references public.stores (id) on delete cascade,
  operation_mode text not null default 'schedule',
  whatsapp_number text not null,
  closed_message text,
  minimum_order_amount numeric(12, 2) not null default 0,
  pickup_enabled boolean not null default true,
  delivery_enabled boolean not null default true,
  coverage_intro text,
  address_text text,
  latitude numeric(9, 6),
  longitude numeric(9, 6),
  updated_by uuid
    references auth.users (id) on delete set null,
  created_at timestamptz not null default statement_timestamp(),
  updated_at timestamptz not null default statement_timestamp(),

  constraint store_settings_operation_mode_valid
    check (operation_mode in ('schedule', 'open', 'closed')),
  constraint store_settings_whatsapp_e164
    check (whatsapp_number ~ '^\+[1-9][0-9]{7,14}$'),
  constraint store_settings_closed_message_not_blank
    check (closed_message is null or btrim(closed_message) <> ''),
  constraint store_settings_minimum_order_nonnegative
    check (minimum_order_amount >= 0),
  constraint store_settings_coverage_intro_not_blank
    check (coverage_intro is null or btrim(coverage_intro) <> ''),
  constraint store_settings_address_not_blank
    check (address_text is null or btrim(address_text) <> ''),
  constraint store_settings_coordinates_complete
    check (
      (latitude is null and longitude is null)
      or (latitude is not null and longitude is not null)
    ),
  constraint store_settings_latitude_valid
    check (latitude is null or latitude between -90 and 90),
  constraint store_settings_longitude_valid
    check (longitude is null or longitude between -180 and 180)
);

comment on table public.store_settings is
  'Mutable operational configuration with exactly one row per store.';

comment on column public.store_settings.store_id is
  'Shared primary key and ownership reference to stores.';

comment on column public.store_settings.operation_mode is
  'Uses the weekly schedule or overrides it as explicitly open or closed.';

comment on column public.store_settings.whatsapp_number is
  'Checkout destination in normalized E.164 format.';

comment on column public.store_settings.updated_by is
  'Last authenticated user responsible for changing the settings.';

alter table public.store_settings enable row level security;

-- Access remains denied until public catalog and administrative policies are
-- introduced in their dedicated authorization migrations.
revoke all on table public.store_settings from anon;
revoke all on table public.store_settings from authenticated;

create trigger trg_store_settings_set_updated_at
before update on public.store_settings
for each row
execute function private.set_updated_at();

commit;

