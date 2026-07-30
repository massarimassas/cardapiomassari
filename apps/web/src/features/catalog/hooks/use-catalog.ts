import { useQuery } from '@tanstack/react-query';

import { getPublicCatalog } from '../api/get-public-catalog';

export function useCatalog(storeSlug: string) {
  return useQuery({
    queryKey: ['public-catalog', storeSlug],
    queryFn: () => getPublicCatalog(storeSlug),
  });
}
