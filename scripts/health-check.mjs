const targetUrl = process.env.HEALTHCHECK_URL ?? 'https://cardapiomassari.pages.dev';
const supabaseUrl = process.env.HEALTHCHECK_SUPABASE_URL;
const supabaseKey = process.env.HEALTHCHECK_SUPABASE_KEY;
const storeSlug = process.env.HEALTHCHECK_STORE_SLUG ?? 'massari';
const timeoutMs = 10_000;

async function request(input, init) {
  return fetch(input, {
    ...init,
    signal: AbortSignal.timeout(timeoutMs),
  });
}

async function checkFrontend() {
  const response = await request(targetUrl, { redirect: 'follow' });
  const csp = response.headers.get('content-security-policy');

  if (!response.ok || !csp || response.headers.get('x-content-type-options') !== 'nosniff') {
    throw new Error('Frontend ou headers de segurança indisponíveis.');
  }

  const statusResponse = await request(new URL('/status', targetUrl));

  if (!statusResponse.ok) {
    throw new Error('Rota de status indisponível.');
  }
}

async function checkAddressServices() {
  const brasilApi = await request('https://brasilapi.com.br/api/cep/v2/20040002');
  const nominatimUrl = new URL('https://nominatim.openstreetmap.org/search');
  nominatimUrl.searchParams.set('countrycodes', 'br');
  nominatimUrl.searchParams.set('format', 'json');
  nominatimUrl.searchParams.set('limit', '1');
  nominatimUrl.searchParams.set('q', 'Avenida Rio Branco, Centro, Rio de Janeiro, RJ, Brasil');
  const nominatim = await request(nominatimUrl, {
    headers: {
      'Accept-Language': 'pt-BR',
      'User-Agent': 'Massari-Health-Check/1.0 (https://cardapiomassari.pages.dev/status)',
    },
  });

  if (!brasilApi.ok || !nominatim.ok) {
    throw new Error('Serviço de endereço indisponível.');
  }
}

async function checkCatalog() {
  if (!supabaseUrl || !supabaseKey) {
    return 'skipped';
  }

  const response = await request(new URL('/rest/v1/rpc/get_public_catalog', supabaseUrl), {
    body: JSON.stringify({ target_store_slug: storeSlug }),
    headers: {
      apikey: supabaseKey,
      Authorization: `Bearer ${supabaseKey}`,
      'Content-Type': 'application/json',
    },
    method: 'POST',
  });
  const catalog = response.ok ? await response.json() : null;

  if (!catalog || !Array.isArray(catalog.categories) || catalog.categories.length === 0) {
    throw new Error('Catálogo público indisponível ou vazio.');
  }

  return 'operational';
}

try {
  await Promise.all([checkFrontend(), checkAddressServices()]);
  const catalog = await checkCatalog();

  console.log(
    JSON.stringify({
      catalog,
      checkedAt: new Date().toISOString(),
      externalAddressServices: 'operational',
      frontend: 'operational',
      status: 'operational',
    }),
  );
} catch (error) {
  console.error(
    JSON.stringify({
      checkedAt: new Date().toISOString(),
      message: error instanceof Error ? error.message : 'Health check falhou.',
      status: 'unavailable',
    }),
  );
  process.exitCode = 1;
}
