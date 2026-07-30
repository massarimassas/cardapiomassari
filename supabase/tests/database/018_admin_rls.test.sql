begin;

create extension if not exists pgtap with schema extensions;

select plan(17);

insert into auth.users (id, email, raw_user_meta_data)
values
  ('00000000-0000-4000-8000-000000000001', 'owner-a@example.test', '{}'),
  ('00000000-0000-4000-8000-000000000002', 'manager-a@example.test', '{}'),
  ('00000000-0000-4000-8000-000000000003', 'editor-a@example.test', '{}'),
  ('00000000-0000-4000-8000-000000000004', 'viewer-a@example.test', '{}'),
  ('00000000-0000-4000-8000-000000000005', 'no-store@example.test', '{}'),
  ('00000000-0000-4000-8000-000000000006', 'owner-b@example.test', '{}'),
  ('00000000-0000-4000-8000-000000000007', 'new-admin@example.test', '{}');

insert into public.profiles (id, full_name)
values
  ('00000000-0000-4000-8000-000000000001', 'Owner A'),
  ('00000000-0000-4000-8000-000000000002', 'Manager A'),
  ('00000000-0000-4000-8000-000000000003', 'Editor A'),
  ('00000000-0000-4000-8000-000000000004', 'Viewer A'),
  ('00000000-0000-4000-8000-000000000005', 'No Store'),
  ('00000000-0000-4000-8000-000000000006', 'Owner B'),
  ('00000000-0000-4000-8000-000000000007', 'New Admin');

insert into public.stores (id, slug, name)
values
  ('10000000-0000-4000-8000-000000000001', 'store-a', 'Store A'),
  ('20000000-0000-4000-8000-000000000002', 'store-b', 'Store B');

insert into public.store_settings (store_id, whatsapp_number)
values
  ('10000000-0000-4000-8000-000000000001', '+5511999990001'),
  ('20000000-0000-4000-8000-000000000002', '+5511999990002');

insert into public.store_admins (store_id, user_id, role, status)
values
  (
    '10000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000001',
    'owner',
    'active'
  ),
  (
    '10000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000002',
    'manager',
    'active'
  ),
  (
    '10000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000003',
    'editor',
    'active'
  ),
  (
    '10000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000004',
    'viewer',
    'active'
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    '00000000-0000-4000-8000-000000000006',
    'owner',
    'active'
  );

insert into public.categories (store_id, slug, name)
values
  ('10000000-0000-4000-8000-000000000001', 'category-a', 'Category A'),
  ('20000000-0000-4000-8000-000000000002', 'category-b', 'Category B');

set local role anon;

select extensions.lives_ok(
  $$select public.get_public_catalog('store-a')$$,
  'anon can execute the public catalog contract'
);

select extensions.throws_ok(
  $$select * from public.products$$,
  '42501',
  'permission denied for table products',
  'anon cannot select domain tables directly'
);

reset role;
select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000005',
  true
);
set local role authenticated;

select extensions.results_eq(
  $$select count(*)::bigint from public.categories$$,
  $$values (0::bigint)$$,
  'authenticated user without a store sees no catalog rows'
);

reset role;
select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000004',
  true
);
set local role authenticated;

select extensions.results_eq(
  $$
    select count(*)::bigint
    from public.categories
    where store_id = '10000000-0000-4000-8000-000000000001'
  $$,
  $$values (1::bigint)$$,
  'viewer reads catalog rows from their store'
);

select extensions.results_eq(
  $$
    select count(*)::bigint
    from public.categories
    where store_id = '20000000-0000-4000-8000-000000000002'
  $$,
  $$values (0::bigint)$$,
  'viewer cannot read another store'
);

select extensions.throws_ok(
  $$
    insert into public.categories (store_id, slug, name)
    values (
      '10000000-0000-4000-8000-000000000001',
      'viewer-write',
      'Viewer Write'
    )
  $$,
  '42501',
  'new row violates row-level security policy for table "categories"',
  'viewer cannot write catalog rows'
);

reset role;
select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000003',
  true
);
set local role authenticated;

select extensions.lives_ok(
  $$
    insert into public.categories (store_id, slug, name)
    values (
      '10000000-0000-4000-8000-000000000001',
      'editor-write',
      'Editor Write'
    )
  $$,
  'editor writes catalog rows in their store'
);

select extensions.throws_ok(
  $$
    insert into public.categories (store_id, slug, name)
    values (
      '20000000-0000-4000-8000-000000000002',
      'cross-store-write',
      'Cross Store Write'
    )
  $$,
  '42501',
  'new row violates row-level security policy for table "categories"',
  'editor cannot write catalog rows in another store'
);

select extensions.results_eq(
  $$
    with changed as (
      update public.store_settings
      set closed_message = 'Editor change'
      where store_id = '10000000-0000-4000-8000-000000000001'
      returning 1
    )
    select count(*)::bigint from changed
  $$,
  $$values (0::bigint)$$,
  'editor cannot update operational settings'
);

reset role;
select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000002',
  true
);
set local role authenticated;

select extensions.results_eq(
  $$
    with changed as (
      update public.store_settings
      set closed_message = 'Manager change'
      where store_id = '10000000-0000-4000-8000-000000000001'
      returning 1
    )
    select count(*)::bigint from changed
  $$,
  $$values (1::bigint)$$,
  'manager updates operational settings in their store'
);

select extensions.results_eq(
  $$
    with changed as (
      update public.store_settings
      set closed_message = 'Cross store manager change'
      where store_id = '20000000-0000-4000-8000-000000000002'
      returning 1
    )
    select count(*)::bigint from changed
  $$,
  $$values (0::bigint)$$,
  'manager cannot update another store'
);

select extensions.results_eq(
  $$
    with changed as (
      update public.stores
      set name = 'Manager Store Rename'
      where id = '10000000-0000-4000-8000-000000000001'
      returning 1
    )
    select count(*)::bigint from changed
  $$,
  $$values (0::bigint)$$,
  'manager cannot change store identity'
);

reset role;
select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000001',
  true
);
set local role authenticated;

select extensions.results_eq(
  $$
    with changed as (
      update public.stores
      set name = 'Owner Store Rename'
      where id = '10000000-0000-4000-8000-000000000001'
      returning 1
    )
    select count(*)::bigint from changed
  $$,
  $$values (1::bigint)$$,
  'owner updates their store identity'
);

select extensions.results_eq(
  $$
    with changed as (
      update public.stores
      set name = 'Cross Store Owner Rename'
      where id = '20000000-0000-4000-8000-000000000002'
      returning 1
    )
    select count(*)::bigint from changed
  $$,
  $$values (0::bigint)$$,
  'owner cannot update another store'
);

select extensions.lives_ok(
  $$
    insert into public.store_admins (store_id, user_id, role, status)
    values (
      '10000000-0000-4000-8000-000000000001',
      '00000000-0000-4000-8000-000000000007',
      'viewer',
      'active'
    )
  $$,
  'owner creates a membership in their store'
);

select extensions.results_eq(
  $$
    with changed as (
      update public.store_admins
      set status = 'disabled'
      where store_id = '10000000-0000-4000-8000-000000000001'
        and user_id = '00000000-0000-4000-8000-000000000001'
      returning 1
    )
    select count(*)::bigint from changed
  $$,
  $$values (0::bigint)$$,
  'active owner cannot be disabled through direct table access'
);

select extensions.results_eq(
  $$
    with changed as (
      update public.store_admins
      set role = 'editor'
      where store_id = '10000000-0000-4000-8000-000000000001'
        and user_id = '00000000-0000-4000-8000-000000000007'
      returning 1
    )
    select count(*)::bigint from changed
  $$,
  $$values (1::bigint)$$,
  'owner manages non-owner memberships'
);

reset role;

select * from finish();

rollback;
