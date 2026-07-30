begin;

-- Keep extensions outside the public schema so their objects are not exposed
-- through the Data API by default.
create extension if not exists pgcrypto with schema extensions;

-- Internal database helpers live outside the exposed API schemas.
create schema if not exists private;

revoke all on schema private from public;
revoke all on schema private from anon;
revoke all on schema private from authenticated;

comment on schema private is
  'Internal implementation details that are not exposed through the Data API.';

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = statement_timestamp();
  return new;
end;
$$;

comment on function private.set_updated_at() is
  'Sets an updated_at column immediately before a row update.';

revoke all on function private.set_updated_at() from public;
revoke all on function private.set_updated_at() from anon;
revoke all on function private.set_updated_at() from authenticated;

commit;

