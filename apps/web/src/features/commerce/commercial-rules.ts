import type { PublicCatalog } from '../catalog/types';

export type FulfillmentMethod = 'delivery' | 'pickup';

type CommercialRulesInput = {
  businessHours: PublicCatalog['business_hours'];
  deliveryAddressComplete: boolean;
  deliveryZones: PublicCatalog['delivery_zones'];
  fulfillmentMethod: FulfillmentMethod | null;
  now: Date;
  selectedDeliveryZoneId: string | null;
  settings: PublicCatalog['settings'];
  subtotalCents: number;
  timezone: string;
};

export type StoreStatus = {
  detail: string;
  isOpen: boolean;
  label: string;
};

export type CommercialEvaluation = {
  canContinue: boolean;
  deliveryFeeCents: number;
  minimumOrderCents: number;
  minimumOrderMissingCents: number;
  selectedDeliveryZone: PublicCatalog['delivery_zones'][number] | null;
  status: StoreStatus;
  totalCents: number;
  validationMessage: string;
};

const weekdayNames: Record<number, string> = {
  1: 'segunda-feira',
  2: 'terça-feira',
  3: 'quarta-feira',
  4: 'quinta-feira',
  5: 'sexta-feira',
  6: 'sábado',
  7: 'domingo',
};

const englishWeekdays: Record<string, number> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7,
};

function parseTime(time: string) {
  const [hours = '0', minutes = '0'] = time.split(':');
  return Number(hours) * 60 + Number(minutes);
}

function formatTime(time: string) {
  return time.slice(0, 5);
}

function nextWeekday(dayOfWeek: number) {
  return dayOfWeek === 7 ? 1 : dayOfWeek + 1;
}

function getLocalClock(now: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    hourCycle: 'h23',
    minute: '2-digit',
    timeZone: timezone,
    weekday: 'short',
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));

  return {
    dayOfWeek: englishWeekdays[values.weekday ?? ''] ?? 1,
    minuteOfDay: Number(values.hour ?? 0) * 60 + Number(values.minute ?? 0),
  };
}

function findOpenPeriod(
  businessHours: PublicCatalog['business_hours'],
  dayOfWeek: number,
  minuteOfDay: number,
) {
  return businessHours.find((period) => {
    const opensAt = parseTime(period.opens_at);
    const closesAt = parseTime(period.closes_at);

    if (!period.closes_next_day) {
      return period.day_of_week === dayOfWeek && minuteOfDay >= opensAt && minuteOfDay < closesAt;
    }

    return (
      (period.day_of_week === dayOfWeek && minuteOfDay >= opensAt) ||
      (nextWeekday(period.day_of_week) === dayOfWeek && minuteOfDay < closesAt)
    );
  });
}

function findNextOpening(
  businessHours: PublicCatalog['business_hours'],
  dayOfWeek: number,
  minuteOfDay: number,
) {
  const candidates = businessHours.map((period) => {
    let dayOffset = (period.day_of_week - dayOfWeek + 7) % 7;
    let minutesUntil = dayOffset * 1440 + parseTime(period.opens_at) - minuteOfDay;

    if (minutesUntil <= 0) {
      dayOffset += 7;
      minutesUntil += 7 * 1440;
    }

    return {
      dayOffset,
      minutesUntil,
      period,
    };
  });

  return candidates.sort((first, second) => first.minutesUntil - second.minutesUntil)[0] ?? null;
}

export function getStoreStatus(
  settings: PublicCatalog['settings'],
  businessHours: PublicCatalog['business_hours'],
  timezone: string,
  now: Date,
): StoreStatus {
  if (settings.operation_mode === 'open') {
    return {
      detail: 'A loja está aceitando pedidos.',
      isOpen: true,
      label: 'Aberto agora',
    };
  }

  if (settings.operation_mode === 'closed') {
    return {
      detail: settings.closed_message ?? 'Os pedidos estão temporariamente pausados.',
      isOpen: false,
      label: 'Fechado agora',
    };
  }

  const localClock = getLocalClock(now, timezone);
  const openPeriod = findOpenPeriod(businessHours, localClock.dayOfWeek, localClock.minuteOfDay);

  if (openPeriod) {
    return {
      detail: `Fecha às ${formatTime(openPeriod.closes_at)}.`,
      isOpen: true,
      label: 'Aberto agora',
    };
  }

  const nextOpening = findNextOpening(businessHours, localClock.dayOfWeek, localClock.minuteOfDay);

  if (!nextOpening) {
    return {
      detail: 'Não há horários disponíveis no momento.',
      isOpen: false,
      label: 'Fechado agora',
    };
  }

  const openingPrefix =
    nextOpening.dayOffset === 0
      ? 'Abre hoje'
      : nextOpening.dayOffset === 1
        ? 'Abre amanhã'
        : `Abre ${weekdayNames[nextOpening.period.day_of_week]}`;

  return {
    detail: `${openingPrefix} às ${formatTime(nextOpening.period.opens_at)}.`,
    isOpen: false,
    label: 'Fechado agora',
  };
}

export function evaluateCommercialRules({
  businessHours,
  deliveryAddressComplete,
  deliveryZones,
  fulfillmentMethod,
  now,
  selectedDeliveryZoneId,
  settings,
  subtotalCents,
  timezone,
}: CommercialRulesInput): CommercialEvaluation {
  const status = getStoreStatus(settings, businessHours, timezone, now);
  const selectedDeliveryZone =
    deliveryZones.find((zone) => zone.id === selectedDeliveryZoneId) ?? null;
  const deliveryFeeCents =
    fulfillmentMethod === 'delivery' ? (selectedDeliveryZone?.delivery_fee_cents ?? 0) : 0;
  const minimumOrderCents =
    fulfillmentMethod === 'delivery'
      ? (selectedDeliveryZone?.minimum_order_cents ?? settings.minimum_order_cents)
      : settings.minimum_order_cents;
  const minimumOrderMissingCents = Math.max(0, minimumOrderCents - subtotalCents);
  const totalCents = subtotalCents + deliveryFeeCents;

  let validationMessage = 'Pedido pronto para continuar.';
  let canContinue = true;

  if (subtotalCents === 0) {
    validationMessage = 'Adicione pelo menos um item ao pedido.';
    canContinue = false;
  } else if (!status.isOpen) {
    validationMessage = status.detail;
    canContinue = false;
  } else if (fulfillmentMethod === null) {
    validationMessage = 'Escolha entrega ou retirada.';
    canContinue = false;
  } else if (fulfillmentMethod === 'delivery' && !settings.delivery_enabled) {
    validationMessage = 'A entrega não está disponível.';
    canContinue = false;
  } else if (fulfillmentMethod === 'pickup' && !settings.pickup_enabled) {
    validationMessage = 'A retirada não está disponível.';
    canContinue = false;
  } else if (fulfillmentMethod === 'delivery' && selectedDeliveryZone === null) {
    validationMessage = 'Informe o CEP e calcule a taxa de entrega.';
    canContinue = false;
  } else if (fulfillmentMethod === 'delivery' && !deliveryAddressComplete) {
    validationMessage = 'Informe o número do endereço de entrega.';
    canContinue = false;
  } else if (minimumOrderMissingCents > 0) {
    validationMessage = 'O pedido mínimo ainda não foi atingido.';
    canContinue = false;
  }

  return {
    canContinue,
    deliveryFeeCents,
    minimumOrderCents,
    minimumOrderMissingCents,
    selectedDeliveryZone,
    status,
    totalCents,
    validationMessage,
  };
}
