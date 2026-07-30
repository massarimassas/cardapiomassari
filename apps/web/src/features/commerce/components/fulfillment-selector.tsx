import { ShoppingBag, Truck } from 'lucide-react';

import type { PublicCatalog } from '../../catalog/types';
import type { FulfillmentMethod } from '../commercial-rules';
import type { DeliveryAddress, DeliveryQuote } from '../delivery-quote';
import { DeliveryAddressForm } from './delivery-address-form';

type FulfillmentSelectorProps = {
  deliveryAddress: DeliveryAddress;
  deliveryQuote: DeliveryQuote;
  method: FulfillmentMethod | null;
  settings: PublicCatalog['settings'];
  onCalculateDelivery: () => void;
  onDeliveryAddressChange: (address: DeliveryAddress) => void;
  onMethodChange: (method: FulfillmentMethod) => void;
};

export function FulfillmentSelector({
  deliveryAddress,
  deliveryQuote,
  method,
  onCalculateDelivery,
  onDeliveryAddressChange,
  onMethodChange,
  settings,
}: FulfillmentSelectorProps) {
  const showMethodSelector = settings.delivery_enabled && settings.pickup_enabled;

  return (
    <section className="fulfillment" aria-labelledby="fulfillment-title">
      {showMethodSelector ? (
        <>
          <h3 id="fulfillment-title">Como você quer receber?</h3>
          <div className="fulfillment__methods">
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
          </div>
        </>
      ) : (
        <h3 id="fulfillment-title">
          {method === 'delivery' ? 'Entrega no seu endereço' : 'Retirada no local'}
        </h3>
      )}

      {method === 'delivery' ? (
        <DeliveryAddressForm
          address={deliveryAddress}
          quote={deliveryQuote}
          onAddressChange={onDeliveryAddressChange}
          onCalculate={onCalculateDelivery}
        />
      ) : null}
    </section>
  );
}
