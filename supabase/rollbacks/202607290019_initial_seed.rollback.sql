begin;

delete from public.product_modifier_groups
where modifier_group_id = 'a4000000-0000-4000-8000-000000000001';

delete from public.modifier_options
where id in (
  'a5000000-0000-4000-8000-000000000001',
  'a5000000-0000-4000-8000-000000000002',
  'a5000000-0000-4000-8000-000000000003',
  'a5000000-0000-4000-8000-000000000004'
);

delete from public.modifier_groups
where id = 'a4000000-0000-4000-8000-000000000001';

delete from public.product_variants
where id between
  'a3000000-0000-4000-8000-000000000001'
  and 'a3000000-0000-4000-8000-000000000016';

delete from public.products
where id between
  'a2000000-0000-4000-8000-000000000001'
  and 'a2000000-0000-4000-8000-000000000010';

delete from public.categories
where id in (
  'a1000000-0000-4000-8000-000000000001',
  'a1000000-0000-4000-8000-000000000002'
);

delete from public.business_hours
where id between
  'a6000000-0000-4000-8000-000000000001'
  and 'a6000000-0000-4000-8000-000000000006';

delete from public.delivery_zones
where id in (
  'a7000000-0000-4000-8000-000000000001',
  'a7000000-0000-4000-8000-000000000002'
);

delete from public.store_settings
where store_id = 'a0000000-0000-4000-8000-000000000001';

delete from public.stores
where id = 'a0000000-0000-4000-8000-000000000001';

commit;
