import { z } from 'zod';

import type { PublicCatalog } from '../catalog/types';

export type DeliveryAddress = {
  city: string;
  complement: string;
  neighborhood: string;
  number: string;
  postalCode: string;
  street: string;
};

export type DeliveryQuote =
  | { status: 'idle' }
  | { status: 'loading' }
  | { message: string; status: 'error' }
  | {
      distanceKm: number;
      status: 'ready';
      zone: PublicCatalog['delivery_zones'][number];
    };

type Coordinates = {
  latitude: number;
  longitude: number;
};

const postalCodeResponseSchema = z.object({
  cep: z.string(),
  city: z.string(),
  neighborhood: z.string(),
  state: z.string(),
  street: z.string(),
  location: z.object({
    coordinates: z.object({
      latitude: z.coerce.number().optional(),
      longitude: z.coerce.number().optional(),
    }),
  }),
});

const postalCodeCache = new Map<string, z.infer<typeof postalCodeResponseSchema>>();
const coordinatesCache = new Map<string, Coordinates>();
const nearDistanceLimitKm = 1.5;
let lastNominatimRequestAt = 0;

export const emptyDeliveryAddress: DeliveryAddress = {
  city: '',
  complement: '',
  neighborhood: '',
  number: '',
  postalCode: '',
  street: '',
};

export function normalizePostalCode(value: string) {
  return value.replace(/\D/g, '').slice(0, 8);
}

export function formatPostalCode(value: string) {
  const normalized = normalizePostalCode(value);
  return normalized.length > 5
    ? `${normalized.slice(0, 5)}-${normalized.slice(5)}`
    : normalized;
}

async function lookupPostalCode(postalCode: string) {
  const normalized = normalizePostalCode(postalCode);

  if (normalized.length !== 8) {
    throw new Error('Informe um CEP válido com 8 números.');
  }

  const cached = postalCodeCache.get(normalized);
  if (cached) {
    return cached;
  }

  const response = await fetch(`https://brasilapi.com.br/api/cep/v2/${normalized}`);
  if (!response.ok) {
    throw new Error('Não foi possível localizar esse CEP.');
  }

  const parsed = postalCodeResponseSchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new Error('O CEP não possui coordenadas disponíveis.');
  }

  postalCodeCache.set(normalized, parsed.data);
  return parsed.data;
}

async function lookupPostalCodeCoordinates(
  postalCode: string,
  address: z.infer<typeof postalCodeResponseSchema>,
) {
  const normalized = normalizePostalCode(postalCode);
  const cached = coordinatesCache.get(normalized);
  if (cached) {
    return cached;
  }

  const embeddedCoordinates = address.location.coordinates;
  if (
    embeddedCoordinates.latitude !== undefined &&
    embeddedCoordinates.longitude !== undefined
  ) {
    const coordinates = {
      latitude: embeddedCoordinates.latitude,
      longitude: embeddedCoordinates.longitude,
    };
    coordinatesCache.set(normalized, coordinates);
    return coordinates;
  }

  const delay = Math.max(0, 1000 - (Date.now() - lastNominatimRequestAt));
  if (delay > 0) {
    await new Promise((resolve) => window.setTimeout(resolve, delay));
  }

  const url = new URL('https://nominatim.openstreetmap.org/search');
  url.searchParams.set('accept-language', 'pt-BR');
  url.searchParams.set('countrycodes', 'br');
  url.searchParams.set('format', 'json');
  url.searchParams.set('limit', '1');
  url.searchParams.set(
    'q',
    [address.street, address.neighborhood, address.city, address.state, 'Brasil']
      .filter(Boolean)
      .join(', '),
  );
  lastNominatimRequestAt = Date.now();

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Não foi possível obter as coordenadas desse CEP.');
  }

  const parsed = z
    .array(
      z.object({
        lat: z.coerce.number(),
        lon: z.coerce.number(),
      }),
    )
    .safeParse(await response.json());
  const result = parsed.success ? parsed.data[0] : undefined;

  if (!result) {
    throw new Error('O CEP não possui coordenadas disponíveis.');
  }

  const coordinates = {
    latitude: result.lat,
    longitude: result.lon,
  };
  coordinatesCache.set(normalized, coordinates);
  return coordinates;
}

function extractPostalCode(address: string | null) {
  return address?.match(/\b\d{5}-?\d{3}\b/)?.[0] ?? null;
}

function calculateDistanceKm(origin: Coordinates, destination: Coordinates) {
  const earthRadiusKm = 6371;
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeDelta = toRadians(destination.latitude - origin.latitude);
  const longitudeDelta = toRadians(destination.longitude - origin.longitude);
  const originLatitude = toRadians(origin.latitude);
  const destinationLatitude = toRadians(destination.latitude);
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(originLatitude) *
      Math.cos(destinationLatitude) *
      Math.sin(longitudeDelta / 2) ** 2;

  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

function selectZoneByDistance(
  zones: PublicCatalog['delivery_zones'],
  distanceKm: number,
) {
  if (zones.length === 0) {
    return null;
  }

  if (zones.length === 1) {
    return zones[0];
  }

  return distanceKm <= nearDistanceLimitKm ? zones[0] : zones[1];
}

export async function getDeliveryQuote({
  address,
  deliveryZones,
  storeAddress,
  storeLatitude,
  storeLongitude,
}: {
  address: DeliveryAddress;
  deliveryZones: PublicCatalog['delivery_zones'];
  storeAddress: string | null;
  storeLatitude: number | null;
  storeLongitude: number | null;
}) {
  const destination = await lookupPostalCode(address.postalCode);
  const destinationCoordinates = await lookupPostalCodeCoordinates(
    address.postalCode,
    destination,
  );
  let origin: Coordinates;

  if (storeLatitude !== null && storeLongitude !== null) {
    origin = {
      latitude: storeLatitude,
      longitude: storeLongitude,
    };
  } else {
    const storePostalCode = extractPostalCode(storeAddress);
    if (!storePostalCode) {
      throw new Error('A loja ainda não possui coordenadas ou CEP configurados.');
    }

    const storeLocation = await lookupPostalCode(storePostalCode);
    origin = await lookupPostalCodeCoordinates(storePostalCode, storeLocation);
  }

  const distanceKm = calculateDistanceKm(origin, destinationCoordinates);
  const zone = selectZoneByDistance(deliveryZones, distanceKm);

  if (!zone) {
    throw new Error('A loja ainda não possui regras de entrega configuradas.');
  }

  return {
    address: {
      ...address,
      city: destination.city,
      neighborhood: destination.neighborhood,
      postalCode: formatPostalCode(destination.cep),
      street: destination.street,
    },
    distanceKm,
    zone,
  };
}
