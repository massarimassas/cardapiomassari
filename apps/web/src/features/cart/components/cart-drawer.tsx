import { Pencil, ShoppingBasket, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '../../../components/ui/button';
import { QuantitySelector } from '../../../components/ui/quantity-selector';
import { CheckoutForm } from '../../checkout/components/checkout-form';
import { FulfillmentSelector } from '../../commerce/components/fulfillment-selector';
import { evaluateCommercialRules, type FulfillmentMethod } from '../../commerce/commercial-rules';
import type { DeliveryAddress, DeliveryQuote } from '../../commerce/delivery-quote';
import type { PublicCatalog } from '../../catalog/types';
import type { CartItem } from '../types';
import { useCart } from '../use-cart';

type CartDrawerProps = {
  businessHours: PublicCatalog['business_hours'];
  currency: string;
  deliveryAddress: DeliveryAddress;
  deliveryQuote: DeliveryQuote;
  deliveryZones: PublicCatalog['delivery_zones'];
  fulfillmentMethod: FulfillmentMethod | null;
  now: Date;
  selectedDeliveryZoneId: string | null;
  settings: PublicCatalog['settings'];
  storeName: string;
  timezone: string;
  onClose: () => void;
  onCalculateDelivery: () => void;
  onDeliveryAddressChange: (address: DeliveryAddress) => void;
  onEdit: (item: CartItem) => void;
  onFulfillmentMethodChange: (method: FulfillmentMethod) => void;
};

function formatPrice(value: number, currency: string) {
  return new Intl.NumberFormat('pt-BR', {
    currency,
    style: 'currency',
  }).format(value / 100);
}

export function CartDrawer({
  businessHours,
  currency,
  deliveryAddress,
  deliveryQuote,
  deliveryZones,
  fulfillmentMethod,
  now,
  onClose,
  onCalculateDelivery,
  onDeliveryAddressChange,
  onEdit,
  onFulfillmentMethodChange,
  selectedDeliveryZoneId,
  settings,
  storeName,
  timezone,
}: CartDrawerProps) {
  const { clearCart, items, removeItem, subtotalCents, updateQuantity } = useCart();
  const [isReadyForCheckout, setIsReadyForCheckout] = useState(false);
  const commercial = evaluateCommercialRules({
    businessHours,
    deliveryAddressComplete: deliveryAddress.number.trim().length > 0,
    deliveryZones,
    fulfillmentMethod,
    now,
    selectedDeliveryZoneId,
    settings,
    subtotalCents,
    timezone,
  });
  const showCheckout = isReadyForCheckout && commercial.canContinue && fulfillmentMethod !== null;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    window.addEventListener('keydown', closeOnEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [onClose]);

  return (
    <div className="cart-drawer" role="presentation">
      <button
        aria-label="Fechar pedido"
        className="cart-drawer__backdrop"
        type="button"
        onClick={onClose}
      />
      <aside
        aria-labelledby="cart-title"
        aria-modal="true"
        className="cart-drawer__panel"
        role="dialog"
      >
        <header className="cart-drawer__header">
          <div>
            <p className="eyebrow">{showCheckout ? 'Finalização' : 'Seu pedido'}</p>
            <h2 id="cart-title">{showCheckout ? 'Enviar pedido' : 'Itens selecionados'}</h2>
          </div>
          <button
            aria-label="Fechar pedido"
            autoFocus
            className="cart-drawer__close"
            type="button"
            onClick={onClose}
          >
            <X aria-hidden="true" />
          </button>
        </header>

        <div className="cart-drawer__content">
          {showCheckout ? (
            <CheckoutForm
              currency={currency}
              deliveryAddress={deliveryAddress}
              deliveryFeeCents={commercial.deliveryFeeCents}
              deliveryZoneName={commercial.selectedDeliveryZone?.name ?? null}
              fulfillmentMethod={fulfillmentMethod}
              items={items}
              storeName={storeName}
              subtotalCents={subtotalCents}
              totalCents={commercial.totalCents}
              whatsappNumber={settings.whatsapp_number}
              onBack={() => setIsReadyForCheckout(false)}
            />
          ) : items.length === 0 ? (
            <div className="cart-empty">
              <ShoppingBasket aria-hidden="true" />
              <h3>Seu pedido está vazio</h3>
              <p>Escolha um item do cardápio para começar.</p>
              <Button variant="secondary" onClick={onClose}>
                Ver cardápio
              </Button>
            </div>
          ) : (
            <>
              <div className="cart-items">
                {items.map((item) => {
                  const selectedModifiers = item.selection.modifiers.flatMap(
                    (group) => group.options,
                  );

                  return (
                    <article className="cart-item" key={item.id}>
                      <div className="cart-item__heading">
                        <div>
                          <h3>{item.selection.productName}</h3>
                          {item.selection.variant ? <p>{item.selection.variant.name}</p> : null}
                        </div>
                        <strong>{formatPrice(item.selection.totalPriceCents, currency)}</strong>
                      </div>

                      {selectedModifiers.length > 0 ? (
                        <ul className="cart-item__modifiers">
                          {selectedModifiers.map((option) => (
                            <li key={option.id}>{option.name}</li>
                          ))}
                        </ul>
                      ) : null}

                      <div className="cart-item__actions">
                        <QuantitySelector
                          compact
                          quantity={item.selection.quantity}
                          onChange={(quantity) => updateQuantity(item.id, quantity)}
                        />
                        <button type="button" onClick={() => onEdit(item)}>
                          <Pencil aria-hidden="true" />
                          Editar
                        </button>
                        <button
                          aria-label={`Remover ${item.selection.productName}`}
                          type="button"
                          onClick={() => removeItem(item.id)}
                        >
                          <Trash2 aria-hidden="true" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>

              <FulfillmentSelector
                deliveryAddress={deliveryAddress}
                deliveryQuote={deliveryQuote}
                method={fulfillmentMethod}
                settings={settings}
                onCalculateDelivery={onCalculateDelivery}
                onDeliveryAddressChange={onDeliveryAddressChange}
                onMethodChange={onFulfillmentMethodChange}
              />
            </>
          )}
        </div>

        {items.length > 0 && !showCheckout ? (
          <footer className="cart-drawer__footer">
            <div
              className={`commercial-status ${commercial.status.isOpen ? 'is-open' : 'is-closed'}`}
            >
              <strong>{commercial.status.label}</strong>
              <span>{commercial.status.detail}</span>
            </div>

            <div className="cart-summary">
              <div>
                <span>Subtotal</span>
                <strong>{formatPrice(subtotalCents, currency)}</strong>
              </div>
              {fulfillmentMethod === 'delivery' && commercial.selectedDeliveryZone ? (
                <div>
                  <span>Entrega</span>
                  <strong>{formatPrice(commercial.deliveryFeeCents, currency)}</strong>
                </div>
              ) : null}
              <div className="cart-summary__total">
                <span>Total</span>
                <strong>{formatPrice(commercial.totalCents, currency)}</strong>
              </div>
            </div>

            {commercial.minimumOrderCents > 0 && fulfillmentMethod ? (
              <p
                className={`minimum-order ${
                  commercial.minimumOrderMissingCents === 0 ? 'is-valid' : ''
                }`}
              >
                {commercial.minimumOrderMissingCents === 0
                  ? `Pedido mínimo de ${formatPrice(commercial.minimumOrderCents, currency)} atingido.`
                  : `Faltam ${formatPrice(commercial.minimumOrderMissingCents, currency)} para o pedido mínimo.`}
              </p>
            ) : null}

            {commercial.selectedDeliveryZone ? (
              <p className="delivery-estimate">
                {commercial.selectedDeliveryZone.name}
                {commercial.selectedDeliveryZone.estimated_delivery_min_minutes !== null &&
                commercial.selectedDeliveryZone.estimated_delivery_max_minutes !== null
                  ? ` · estimativa de ${commercial.selectedDeliveryZone.estimated_delivery_min_minutes}–${commercial.selectedDeliveryZone.estimated_delivery_max_minutes} min`
                  : ''}
              </p>
            ) : null}

            <p
              aria-live="polite"
              className={`commercial-validation ${commercial.canContinue ? 'is-valid' : ''}`}
            >
              {commercial.validationMessage}
            </p>
            <Button disabled={!commercial.canContinue} onClick={() => setIsReadyForCheckout(true)}>
              Continuar pedido
            </Button>
            <button className="cart-clear" type="button" onClick={clearCart}>
              Limpar pedido
            </button>
          </footer>
        ) : null}
      </aside>
    </div>
  );
}
