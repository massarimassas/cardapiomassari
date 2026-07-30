begin;

alter table public.products
  add constraint products_image_path_valid
  check (
    image_path is null
    or (
      split_part(image_path, '/', 1) = store_id::text
      and split_part(image_path, '/', 2) = 'products'
      and split_part(image_path, '/', 3) = id::text
      and split_part(image_path, '/', 4) ~
        '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(avif|webp|jpe?g|png)$'
      and split_part(image_path, '/', 5) = ''
    )
  );

comment on constraint products_image_path_valid on public.products is
  'Requires catalog-media paths owned by the same store and product.';

create or replace function private.can_manage_catalog_media(
  object_name text
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.products as product
    cross join lateral (
      select storage.foldername(object_name) as folders
    ) as object_path
    where cardinality(object_path.folders) = 3
      and (object_path.folders)[1] = product.store_id::text
      and (object_path.folders)[2] = 'products'
      and (object_path.folders)[3] = product.id::text
      and lower(storage.extension(object_name)) in (
        'avif',
        'webp',
        'jpg',
        'jpeg',
        'png'
      )
      and storage.filename(object_name) ~
        '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(avif|webp|jpe?g|png)$'
      and private.has_store_role(
        product.store_id,
        array['owner', 'manager', 'editor']
      )
  );
$$;

comment on function private.can_manage_catalog_media(text) is
  'Checks catalog-media path ownership and the authenticated catalog role.';

revoke all on function private.can_manage_catalog_media(text) from public;
revoke all on function private.can_manage_catalog_media(text) from anon;
revoke all on function private.can_manage_catalog_media(text) from authenticated;

-- Schema usage exposes no function or table by itself; explicit function grants
-- remain required.
grant usage on schema private to authenticated;
grant execute on function private.can_manage_catalog_media(text) to authenticated;

create policy catalog_media_authenticated_insert
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'catalog-media'
  and private.can_manage_catalog_media(name)
);

-- The Storage delete endpoints read object metadata before deleting it. Keep
-- that technical SELECT limited to delete operations so authenticated admins
-- cannot use this policy to list the bucket.
create policy catalog_media_authenticated_select_for_delete
on storage.objects
for select
to authenticated
using (
  bucket_id = 'catalog-media'
  and storage.allow_any_operation(
    array[
      'object.delete',
      'object.delete_many'
    ]
  )
  and private.can_manage_catalog_media(name)
);

create policy catalog_media_authenticated_delete
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'catalog-media'
  and private.can_manage_catalog_media(name)
);

commit;
