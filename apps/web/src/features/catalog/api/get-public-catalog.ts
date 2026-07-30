import { supabase } from '../../../lib/supabase/client';
import { publicCatalogSchema, type PublicCatalog } from '../types';

export async function getPublicCatalog(storeSlug: string): Promise<PublicCatalog | null> {
  const { data, error } = await supabase.rpc('get_public_catalog', {
    target_store_slug: storeSlug,
  });

  if (error) {
    throw new Error(`Falha ao carregar o catálogo: ${error.message}`, {
      cause: error,
    });
  }

  if (data === null) {
    return null;
  }

  const parsedCatalog = publicCatalogSchema.safeParse(data);

  if (!parsedCatalog.success) {
    throw new Error('O contrato público retornado pelo servidor é inválido.', {
      cause: parsedCatalog.error,
    });
  }

  return parsedCatalog.data;
}
