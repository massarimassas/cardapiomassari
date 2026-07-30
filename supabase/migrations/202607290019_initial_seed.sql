begin;

insert into public.stores (id, slug, name)
values (
  'a0000000-0000-4000-8000-000000000001',
  'massari',
  'Massari'
)
on conflict do nothing;

insert into public.store_settings (
  store_id,
  operation_mode,
  whatsapp_number,
  minimum_order_cents,
  pickup_enabled,
  delivery_enabled,
  coverage_intro,
  address_text
)
select
  store.id,
  'schedule',
  '+5521981459653',
  0,
  true,
  true,
  'Atendimento em Santa Margarida e bairros vizinhos.',
  'Rua Pericó, 605, Cosmos, Rio de Janeiro, RJ, 23066-370, Brasil'
from public.stores as store
where store.slug = 'massari'
on conflict do nothing;

insert into public.categories (
  id,
  store_id,
  slug,
  name,
  sort_order
)
select
  seed.id,
  store.id,
  seed.slug,
  seed.name,
  seed.sort_order
from public.stores as store
cross join (
  values
    (
      'a1000000-0000-4000-8000-000000000001'::uuid,
      'pizzas',
      'Pizzas',
      0
    ),
    (
      'a1000000-0000-4000-8000-000000000002'::uuid,
      'bebidas',
      'Bebidas',
      1
    )
) as seed(id, slug, name, sort_order)
where store.slug = 'massari'
on conflict do nothing;

insert into public.products (
  id,
  store_id,
  category_id,
  slug,
  name,
  description,
  status,
  base_price_cents,
  sort_order
)
select
  seed.id,
  store.id,
  category.id,
  seed.slug,
  seed.name,
  seed.description,
  'active',
  seed.base_price_cents,
  seed.sort_order
from public.stores as store
join (
  values
    (
      'a2000000-0000-4000-8000-000000000001'::uuid,
      'pizzas',
      'portuguesa',
      'Portuguesa',
      'Molho de tomate, mussarela derretida, presunto, ovos, cebola e azeitonas, finalizada com orégano.',
      null::integer,
      0
    ),
    (
      'a2000000-0000-4000-8000-000000000002'::uuid,
      'pizzas',
      'marguerita',
      'Marguerita',
      'Molho de tomate, queijo mussarela, tomate fatiado e manjericão.',
      null::integer,
      1
    ),
    (
      'a2000000-0000-4000-8000-000000000003'::uuid,
      'pizzas',
      'frango-catupiry',
      'Frango + catupiry',
      'Frango desfiado temperado, coberto com generosas camadas de Catupiry cremoso sobre base de molho de tomate e mussarela.',
      null::integer,
      2
    ),
    (
      'a2000000-0000-4000-8000-000000000004'::uuid,
      'pizzas',
      'frango-cheddar',
      'Frango + cheddar',
      'Frango desfiado bem temperado, mussarela derretida e cheddar cremoso que traz um sabor marcante e irresistível.',
      null::integer,
      3
    ),
    (
      'a2000000-0000-4000-8000-000000000005'::uuid,
      'pizzas',
      'calabresa',
      'Calabresa',
      'Calabresa fatiada, cebola fresca, mussarela e molho de tomate, finalizada com orégano.',
      null::integer,
      4
    ),
    (
      'a2000000-0000-4000-8000-000000000006'::uuid,
      'pizzas',
      'presunto',
      'Presunto',
      'Molho de tomate, mussarela derretida e fatias de presunto selecionado, finalizada com orégano.',
      null::integer,
      5
    ),
    (
      'a2000000-0000-4000-8000-000000000007'::uuid,
      'pizzas',
      'bacon',
      'Bacon',
      'Cubos de bacon crocante sobre mussarela derretida e molho de tomate, trazendo sabor intenso em cada pedaço.',
      null::integer,
      6
    ),
    (
      'a2000000-0000-4000-8000-000000000008'::uuid,
      'pizzas',
      'mussarela',
      'Mussarela',
      'Clássica pizza de mussarela com molho de tomate e toque de orégano.',
      null::integer,
      7
    ),
    (
      'a2000000-0000-4000-8000-000000000009'::uuid,
      'bebidas',
      'coca-cola-2l',
      'Coca-Cola 2L',
      'Refrigerante 2 litros para acompanhar a pizza.',
      1200,
      0
    ),
    (
      'a2000000-0000-4000-8000-000000000010'::uuid,
      'bebidas',
      'guarana-2l',
      'Guaraná 2L',
      'Refrigerante 2 litros.',
      1000,
      1
    )
) as seed(
  id,
  category_slug,
  slug,
  name,
  description,
  base_price_cents,
  sort_order
)
  on true
join public.categories as category
  on category.store_id = store.id
  and category.slug = seed.category_slug
where store.slug = 'massari'
on conflict do nothing;

insert into public.product_variants (
  id,
  store_id,
  product_id,
  name,
  price_cents,
  is_default,
  sort_order
)
select
  seed.id,
  store.id,
  product.id,
  seed.name,
  seed.price_cents,
  seed.is_default,
  seed.sort_order
from public.stores as store
join (
  values
    ('a3000000-0000-4000-8000-000000000001'::uuid, 'portuguesa', 'Brotinho 18 cm', 1199, true, 0),
    ('a3000000-0000-4000-8000-000000000002'::uuid, 'portuguesa', 'Família 35 cm', 3499, false, 1),
    ('a3000000-0000-4000-8000-000000000003'::uuid, 'marguerita', 'Brotinho 18 cm', 1199, true, 0),
    ('a3000000-0000-4000-8000-000000000004'::uuid, 'marguerita', 'Família 35 cm', 3499, false, 1),
    ('a3000000-0000-4000-8000-000000000005'::uuid, 'frango-catupiry', 'Brotinho 18 cm', 1199, true, 0),
    ('a3000000-0000-4000-8000-000000000006'::uuid, 'frango-catupiry', 'Família 35 cm', 3499, false, 1),
    ('a3000000-0000-4000-8000-000000000007'::uuid, 'frango-cheddar', 'Brotinho 18 cm', 1199, true, 0),
    ('a3000000-0000-4000-8000-000000000008'::uuid, 'frango-cheddar', 'Família 35 cm', 3499, false, 1),
    ('a3000000-0000-4000-8000-000000000009'::uuid, 'calabresa', 'Brotinho 18 cm', 1199, true, 0),
    ('a3000000-0000-4000-8000-000000000010'::uuid, 'calabresa', 'Família 35 cm', 2999, false, 1),
    ('a3000000-0000-4000-8000-000000000011'::uuid, 'presunto', 'Brotinho 18 cm', 1199, true, 0),
    ('a3000000-0000-4000-8000-000000000012'::uuid, 'presunto', 'Família 35 cm', 2999, false, 1),
    ('a3000000-0000-4000-8000-000000000013'::uuid, 'bacon', 'Brotinho 18 cm', 1199, true, 0),
    ('a3000000-0000-4000-8000-000000000014'::uuid, 'bacon', 'Família 35 cm', 2999, false, 1),
    ('a3000000-0000-4000-8000-000000000015'::uuid, 'mussarela', 'Brotinho 18 cm', 1199, true, 0),
    ('a3000000-0000-4000-8000-000000000016'::uuid, 'mussarela', 'Família 35 cm', 2999, false, 1)
) as seed(id, product_slug, name, price_cents, is_default, sort_order)
  on true
join public.products as product
  on product.store_id = store.id
  and product.slug = seed.product_slug
where store.slug = 'massari'
on conflict do nothing;

insert into public.modifier_groups (
  id,
  store_id,
  name,
  description,
  min_selections,
  max_selections,
  sort_order
)
select
  'a4000000-0000-4000-8000-000000000001',
  store.id,
  'Adicionais',
  'Escolha ingredientes extras para sua pizza.',
  0,
  4,
  0
from public.stores as store
where store.slug = 'massari'
on conflict do nothing;

insert into public.modifier_options (
  id,
  store_id,
  modifier_group_id,
  name,
  price_delta_cents,
  sort_order
)
select
  seed.id,
  store.id,
  'a4000000-0000-4000-8000-000000000001',
  seed.name,
  seed.price_delta_cents,
  seed.sort_order
from public.stores as store
cross join (
  values
    ('a5000000-0000-4000-8000-000000000001'::uuid, 'Catupiry', 400, 0),
    ('a5000000-0000-4000-8000-000000000002'::uuid, 'Bacon', 500, 1),
    ('a5000000-0000-4000-8000-000000000003'::uuid, 'Cheddar', 400, 2),
    ('a5000000-0000-4000-8000-000000000004'::uuid, 'Azeitona', 200, 3)
) as seed(id, name, price_delta_cents, sort_order)
where store.slug = 'massari'
on conflict do nothing;

insert into public.product_modifier_groups (
  store_id,
  product_id,
  modifier_group_id,
  sort_order
)
select
  store.id,
  product.id,
  'a4000000-0000-4000-8000-000000000001',
  0
from public.stores as store
join public.products as product
  on product.store_id = store.id
join (
  values
    ('portuguesa'),
    ('marguerita'),
    ('frango-catupiry'),
    ('frango-cheddar'),
    ('calabresa'),
    ('presunto'),
    ('bacon'),
    ('mussarela')
) as seed(product_slug)
  on seed.product_slug = product.slug
where store.slug = 'massari'
on conflict do nothing;

insert into public.business_hours (
  id,
  store_id,
  day_of_week,
  opens_at,
  closes_at
)
select
  seed.id,
  store.id,
  seed.day_of_week,
  seed.opens_at,
  seed.closes_at
from public.stores as store
cross join (
  values
    ('a6000000-0000-4000-8000-000000000001'::uuid, 2::smallint, '19:00'::time, '23:59'::time),
    ('a6000000-0000-4000-8000-000000000002'::uuid, 3::smallint, '21:00'::time, '23:59'::time),
    ('a6000000-0000-4000-8000-000000000003'::uuid, 4::smallint, '19:00'::time, '23:59'::time),
    ('a6000000-0000-4000-8000-000000000004'::uuid, 5::smallint, '19:00'::time, '23:59'::time),
    ('a6000000-0000-4000-8000-000000000005'::uuid, 6::smallint, '19:00'::time, '23:59'::time),
    ('a6000000-0000-4000-8000-000000000006'::uuid, 7::smallint, '21:00'::time, '23:59'::time)
) as seed(id, day_of_week, opens_at, closes_at)
where store.slug = 'massari'
on conflict do nothing;

insert into public.delivery_zones (
  id,
  store_id,
  slug,
  name,
  description,
  delivery_fee_cents,
  estimated_delivery_min_minutes,
  estimated_delivery_max_minutes,
  sort_order
)
select
  seed.id,
  store.id,
  seed.slug,
  seed.name,
  seed.description,
  seed.delivery_fee_cents,
  seed.estimated_delivery_min_minutes,
  seed.estimated_delivery_max_minutes,
  seed.sort_order
from public.stores as store
cross join (
  values
    (
      'a7000000-0000-4000-8000-000000000001'::uuid,
      'ate-1-5-km',
      'Até 1,5 km',
      'Zona próxima da Massari.',
      300,
      30,
      45,
      0
    ),
    (
      'a7000000-0000-4000-8000-000000000002'::uuid,
      'acima-1-5-km',
      'Acima de 1,5 km',
      'Taxa para regiões mais distantes dentro da área atendida.',
      600,
      40,
      60,
      1
    )
) as seed(
  id,
  slug,
  name,
  description,
  delivery_fee_cents,
  estimated_delivery_min_minutes,
  estimated_delivery_max_minutes,
  sort_order
)
where store.slug = 'massari'
on conflict do nothing;

do $$
declare
  catalog jsonb;
  category_count integer;
  product_count integer;
begin
  catalog := public.get_public_catalog('massari');

  if catalog is null then
    raise exception 'Initial Massari catalog contract returned null';
  end if;

  category_count := jsonb_array_length(catalog -> 'categories');

  select coalesce(sum(jsonb_array_length(category -> 'products')), 0)
  into product_count
  from jsonb_array_elements(catalog -> 'categories') as category;

  if catalog ->> 'contract_version' <> '1'
    or category_count <> 2
    or product_count <> 10
  then
    raise exception
      'Initial catalog validation failed: contract %, categories %, products %',
      catalog ->> 'contract_version',
      category_count,
      product_count;
  end if;
end;
$$;

commit;
