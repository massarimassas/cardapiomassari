begin;

create table public.business_hours (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null
    references public.stores (id) on delete restrict,
  day_of_week smallint not null,
  opens_at time without time zone not null,
  closes_at time without time zone not null,
  closes_next_day boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default statement_timestamp(),
  updated_at timestamptz not null default statement_timestamp(),

  constraint business_hours_store_day_open_unique
    unique (store_id, day_of_week, opens_at),
  constraint business_hours_day_of_week_valid
    check (day_of_week between 1 and 7),
  constraint business_hours_interval_valid
    check (
      (not closes_next_day and closes_at > opens_at)
      or (closes_next_day and closes_at <= opens_at)
    )
);

comment on table public.business_hours is
  'Recurring weekly opening periods evaluated in the owning store timezone.';

comment on column public.business_hours.day_of_week is
  'ISO 8601 weekday number from Monday (1) through Sunday (7).';

comment on column public.business_hours.opens_at is
  'Local opening time interpreted using stores.timezone.';

comment on column public.business_hours.closes_at is
  'Local closing time interpreted using stores.timezone.';

comment on column public.business_hours.closes_next_day is
  'Whether the closing time occurs on the calendar day after day_of_week.';

comment on column public.business_hours.is_active is
  'Whether the recurring opening period participates in schedule evaluation.';

create index business_hours_active_store_schedule_idx
  on public.business_hours (store_id, day_of_week, opens_at, closes_at)
  where is_active;

alter table public.business_hours enable row level security;

-- Access remains denied until public catalog and administrative policies are
-- introduced in their dedicated authorization migrations.
revoke all on table public.business_hours from anon;
revoke all on table public.business_hours from authenticated;

create trigger trg_business_hours_set_updated_at
before update on public.business_hours
for each row
execute function private.set_updated_at();

commit;
