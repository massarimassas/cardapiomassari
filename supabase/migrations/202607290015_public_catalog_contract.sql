begin;

create or replace function public.get_public_catalog(
  target_store_slug text
)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'contract_version', 1,
    'catalog_version', store_record.catalog_version,
    'store', jsonb_build_object(
      'id', store_record.id,
      'slug', store_record.slug,
      'name', store_record.name,
      'timezone', store_record.timezone,
      'currency', store_record.currency
    ),
    'settings', jsonb_build_object(
      'operation_mode', store_settings.operation_mode,
      'whatsapp_number', store_settings.whatsapp_number,
      'closed_message', store_settings.closed_message,
      'minimum_order_cents', store_settings.minimum_order_cents,
      'pickup_enabled', store_settings.pickup_enabled,
      'delivery_enabled', store_settings.delivery_enabled,
      'coverage_intro', store_settings.coverage_intro,
      'address_text', store_settings.address_text,
      'latitude', store_settings.latitude,
      'longitude', store_settings.longitude
    ),
    'business_hours', coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', business_period.id,
            'day_of_week', business_period.day_of_week,
            'opens_at', business_period.opens_at,
            'closes_at', business_period.closes_at,
            'closes_next_day', business_period.closes_next_day
          )
          order by
            business_period.day_of_week,
            business_period.opens_at,
            business_period.id
        )
        from public.business_hours as business_period
        where business_period.store_id = store_record.id
          and business_period.is_active
      ),
      '[]'::jsonb
    ),
    'delivery_zones', coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', delivery_zone.id,
            'slug', delivery_zone.slug,
            'name', delivery_zone.name,
            'description', delivery_zone.description,
            'delivery_fee_cents', delivery_zone.delivery_fee_cents,
            'minimum_order_cents', coalesce(
              delivery_zone.minimum_order_cents_override,
              store_settings.minimum_order_cents
            ),
            'estimated_delivery_min_minutes',
              delivery_zone.estimated_delivery_min_minutes,
            'estimated_delivery_max_minutes',
              delivery_zone.estimated_delivery_max_minutes
          )
          order by delivery_zone.sort_order, delivery_zone.id
        )
        from public.delivery_zones as delivery_zone
        where delivery_zone.store_id = store_record.id
          and delivery_zone.is_active
      ),
      '[]'::jsonb
    ),
    'categories', coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', category.id,
            'slug', category.slug,
            'name', category.name,
            'description', category.description,
            'products', coalesce(
              (
                select jsonb_agg(
                  jsonb_build_object(
                    'id', product.id,
                    'slug', product.slug,
                    'name', product.name,
                    'description', product.description,
                    'base_price_cents', product.base_price_cents,
                    'image_path', product.image_path,
                    'variants', coalesce(
                      (
                        select jsonb_agg(
                          jsonb_build_object(
                            'id', variant.id,
                            'name', variant.name,
                            'price_cents', variant.price_cents,
                            'compare_at_price_cents',
                              variant.compare_at_price_cents,
                            'is_default', variant.is_default
                          )
                          order by variant.sort_order, variant.id
                        )
                        from public.product_variants as variant
                        where variant.store_id = store_record.id
                          and variant.product_id = product.id
                          and variant.is_active
                      ),
                      '[]'::jsonb
                    ),
                    'modifier_groups', coalesce(
                      (
                        select jsonb_agg(
                          jsonb_build_object(
                            'id', modifier_group.id,
                            'name', modifier_group.name,
                            'description', modifier_group.description,
                            'min_selections', coalesce(
                              product_group.min_selections_override,
                              modifier_group.min_selections
                            ),
                            'max_selections', coalesce(
                              product_group.max_selections_override,
                              modifier_group.max_selections
                            ),
                            'options', coalesce(
                              (
                                select jsonb_agg(
                                  jsonb_build_object(
                                    'id', modifier_option.id,
                                    'name', modifier_option.name,
                                    'price_delta_cents',
                                      modifier_option.price_delta_cents
                                  )
                                  order by
                                    modifier_option.sort_order,
                                    modifier_option.id
                                )
                                from public.modifier_options as modifier_option
                                where modifier_option.store_id = store_record.id
                                  and modifier_option.modifier_group_id =
                                    modifier_group.id
                                  and modifier_option.is_active
                              ),
                              '[]'::jsonb
                            )
                          )
                          order by
                            product_group.sort_order,
                            modifier_group.id
                        )
                        from public.product_modifier_groups as product_group
                        join public.modifier_groups as modifier_group
                          on modifier_group.store_id = product_group.store_id
                          and modifier_group.id =
                            product_group.modifier_group_id
                        where product_group.store_id = store_record.id
                          and product_group.product_id = product.id
                          and modifier_group.is_active
                      ),
                      '[]'::jsonb
                    )
                  )
                  order by product.sort_order, product.id
                )
                from public.products as product
                where product.store_id = store_record.id
                  and product.category_id = category.id
                  and product.status = 'active'
              ),
              '[]'::jsonb
            )
          )
          order by category.sort_order, category.id
        )
        from public.categories as category
        where category.store_id = store_record.id
          and category.is_active
      ),
      '[]'::jsonb
    )
  )
  from public.stores as store_record
  left join public.store_settings as store_settings
    on store_settings.store_id = store_record.id
  where store_record.slug = target_store_slug
    and store_record.status = 'active';
$$;

comment on function public.get_public_catalog(text) is
  'Returns the versioned public catalog contract for one active store slug.';

revoke all on function public.get_public_catalog(text) from public;
revoke all on function public.get_public_catalog(text) from anon;
revoke all on function public.get_public_catalog(text) from authenticated;
grant execute on function public.get_public_catalog(text) to anon;
grant execute on function public.get_public_catalog(text) to authenticated;

commit;
