import { getPublicCatalog } from '../catalog/api/get-public-catalog';
import type { PublicCatalog } from '../catalog/types';
import { getCatalogMediaUrl } from '../catalog/utils/get-catalog-media-url';

const checkTimeoutMs = 8_000;
const probePostalCode = '20040002';

export type OperationalStatus = 'operational' | 'degraded' | 'unavailable' | 'not_applicable';

export type OperationalCheck = {
  detail: string;
  name: string;
  status: OperationalStatus;
};

export type OperationalSnapshot = {
  business: OperationalCheck;
  catalogVersion: number | null;
  checkedAt: string;
  dependencies: OperationalCheck[];
};

async function fetchWithTimeout(input: URL | string, init?: RequestInit) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), checkTimeoutMs);

  try {
    return await fetch(input, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    window.clearTimeout(timeout);
  }
}

function unavailable(name: string): OperationalCheck {
  return {
    detail: 'A verificação não respondeu dentro do esperado.',
    name,
    status: 'unavailable',
  };
}

async function checkCatalog(storeSlug: string) {
  try {
    const catalog = await getPublicCatalog(storeSlug);

    if (!catalog) {
      return {
        catalog: null,
        check: unavailable('Catálogo público'),
      };
    }

    return {
      catalog,
      check: {
        detail: 'Contrato público carregado e validado.',
        name: 'Catálogo público',
        status: 'operational',
      } satisfies OperationalCheck,
    };
  } catch {
    return {
      catalog: null,
      check: unavailable('Catálogo público'),
    };
  }
}

async function checkStorage(catalog: PublicCatalog | null): Promise<OperationalCheck> {
  const imagePath = catalog?.categories
    .flatMap((category) => category.products)
    .find((product) => product.image_path)?.image_path;

  if (!imagePath) {
    return {
      detail: 'Não há mídia publicada para uma verificação ativa.',
      name: 'Mídia do catálogo',
      status: 'not_applicable',
    };
  }

  try {
    const response = await fetchWithTimeout(getCatalogMediaUrl(imagePath), {
      cache: 'no-store',
    });

    return response.ok
      ? {
          detail: 'Uma mídia pública respondeu corretamente.',
          name: 'Mídia do catálogo',
          status: 'operational',
        }
      : unavailable('Mídia do catálogo');
  } catch {
    return unavailable('Mídia do catálogo');
  }
}

async function checkBrasilApi(): Promise<OperationalCheck> {
  try {
    const response = await fetchWithTimeout(
      `https://brasilapi.com.br/api/cep/v2/${probePostalCode}`,
      {
        cache: 'no-store',
      },
    );

    return response.ok
      ? {
          detail: 'Consulta de endereço respondeu corretamente.',
          name: 'Consulta de CEP',
          status: 'operational',
        }
      : unavailable('Consulta de CEP');
  } catch {
    return unavailable('Consulta de CEP');
  }
}

async function checkNominatim(): Promise<OperationalCheck> {
  const url = new URL('https://nominatim.openstreetmap.org/search');
  url.searchParams.set('countrycodes', 'br');
  url.searchParams.set('format', 'json');
  url.searchParams.set('limit', '1');
  url.searchParams.set('q', 'Avenida Rio Branco, Centro, Rio de Janeiro, RJ, Brasil');

  try {
    const response = await fetchWithTimeout(url, {
      cache: 'no-store',
      headers: {
        'Accept-Language': 'pt-BR',
      },
    });
    const result = response.ok ? ((await response.json()) as unknown) : null;

    return Array.isArray(result) && result.length > 0
      ? {
          detail: 'Geocodificação respondeu corretamente.',
          name: 'Geocodificação',
          status: 'operational',
        }
      : unavailable('Geocodificação');
  } catch {
    return unavailable('Geocodificação');
  }
}

function getBusinessHealth(catalog: PublicCatalog | null): OperationalCheck {
  if (!catalog) {
    return unavailable('Fluxo de pedido');
  }

  const productCount = catalog.categories.reduce(
    (total, category) => total + category.products.length,
    0,
  );
  const canFulfill = catalog.settings.delivery_enabled || catalog.settings.pickup_enabled;
  const isOperational =
    catalog.categories.length > 0 &&
    productCount > 0 &&
    canFulfill &&
    catalog.settings.whatsapp_number.trim().length > 0;

  return isOperational
    ? {
        detail: `${catalog.categories.length} categorias e ${productCount} produtos disponíveis para pedido.`,
        name: 'Fluxo de pedido',
        status: 'operational',
      }
    : {
        detail: 'O catálogo carregou, mas o fluxo comercial está incompleto.',
        name: 'Fluxo de pedido',
        status: 'degraded',
      };
}

export async function getOperationalSnapshot(storeSlug: string): Promise<OperationalSnapshot> {
  const [catalogResult, brasilApi, nominatim] = await Promise.all([
    checkCatalog(storeSlug),
    checkBrasilApi(),
    checkNominatim(),
  ]);
  const storage = await checkStorage(catalogResult.catalog);

  return {
    business: getBusinessHealth(catalogResult.catalog),
    catalogVersion: catalogResult.catalog?.catalog_version ?? null,
    checkedAt: new Date().toISOString(),
    dependencies: [catalogResult.check, storage, brasilApi, nominatim],
  };
}
