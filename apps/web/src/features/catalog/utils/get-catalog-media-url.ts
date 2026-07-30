import { supabase } from '../../../lib/supabase/client';

export function getCatalogMediaUrl(imagePath: string) {
  return supabase.storage.from('catalog-media').getPublicUrl(imagePath).data.publicUrl;
}
