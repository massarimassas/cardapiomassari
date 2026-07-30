import { ShoppingBag, Truck } from 'lucide-react';

import type { PublicCatalog } from '../../catalog/types';
import type { FulfillmentMethod } from '../commercial-rules';

type FulfillmentSelectorProps = {
  deliveryZones: PublicCatalog['delivery_zones'];
  method: FulfillmentMethod | null;
  selectedDeliveryZoneId: string | null;
  settings: PublicCatalog['settings'];
  onDeliveryZoneChange: (zoneId: string) => void;
  onMethodChange: (method: FulfillmentMethod) => void;
};

function formatMinutes(minimum: number | null, maximum: number | null) {
  if (minimum === null || maximum === null) {
    return null;
  }

  return minimum === maximum ? `${minimum} min` : `${minimum}–${maximum} min`;
}

export function FulfillmentSelector({
  deliveryZones,
  method,
  onDeliveryZoneChange,
  onMethodChange,
  selectedDeliveryZoneId,
  settings,
}: FulfillmentSelectorProps) {
  return (
    <section className="fulfillment" aria-labelledby="fulfillment-title">
      <h3 id="fulfillment-title">Como você quer receber?</h3>
      <div className="fulfillment__methods">
        {settings.delivery_enabled ? (
          <label className={method === 'delivery' ? 'is-selected' : ''}>
            <input
              checked={method === 'delivery'}
              name="fulfillment-method"
              type="radio"
              onChange={() => onMethodChange('delivery')}
            />
            <Truck aria-hidden="true" />
            <span>
              <strong>Entrega</strong>
              <small>Receba no seu endereço</small>
            </span>
          </label>
        ) : null}

        {settings.pickup_enabled ? (
          <label className={method === 'pickup' ? 'is-selected' : ''}>
            <input
              checked={method === 'pickup'}
              name="fulfillment-method"
              type="radio"
              onChange={() => onMethodChange('pickup')}
            />
            <ShoppingBag aria-hidden="true" />
            <span>
              <strong>Retirada</strong>
              <small>Busque diretamente na loja</small>
            </span>
          </label>
        ) : null}
      </div>

      {method === 'delivery' ? (
        <label className="fulfillment__zone">
          <span>Região de entrega</span>
          <select
            value={selectedDeliveryZoneId ?? ''}
            onChange={(event) => onDeliveryZoneChange(event.target.value)}
          >
            <option value="" disabled>
              Selecione sua região
            </option>
            {deliveryZones.map((zone) => {
              const estimate = formatMinutes(
                zone.estimated_delivery_min_minutes,
                zone.estimated_delivery_max_minutes,
              );

              return (
                <option key={zone.id} value={zone.id}>
                  {zone.name}
                  {estimate ? ` · ${estimate}` : ''}
                </option>
              );
            })}
          </select>
        </label>
      ) : null}
    </section>
  );
}
