begin;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  avatar_path text,
  created_at timestamptz not null default statement_timestamp(),
  updated_at timestamptz not null default statement_timestamp(),

  constraint profiles_full_name_not_blank
    check (btrim(full_name) <> ''),
  constraint profiles_avatar_path_not_blank
    check (avatar_path is null or btrim(avatar_path) <> '')
);

comment on table public.profiles is
  'Application profile data associated one-to-one with Supabase Auth users.';

comment on column public.profiles.id is
  'References the credential owner in auth.users.';

comment on column public.profiles.full_name is
  'Display name used by the administrative application.';

comment on column public.profiles.avatar_path is
  'Optional Storage object path. It is not a public URL.';

alter table public.profiles enable row level security;

-- Access remains denied until profile policies and explicit grants are introduced
-- in the authorization migrations.
revoke all on table public.profiles from anon;
revoke all on table public.profiles from authenticated;

create trigger trg_profiles_set_updated_at
before update on public.profiles
for each row
execute function private.set_updated_at();

commit;

