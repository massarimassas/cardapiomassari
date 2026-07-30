import { ArrowLeft, MessageCircle } from 'lucide-react';
import { useState, type FormEvent } from 'react';

import { Button } from '../../../components/ui/button';
import type { CartItem } from '../../cart/types';
import type { FulfillmentMethod } from '../../commerce/commercial-rules';
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppOrderUrl,
  type CheckoutCustomer,
} from '../build-whatsapp-order-message';
import { validateCheckoutCustomer, type CheckoutErrors } from '../checkout-validation';

type CheckoutFormProps = {
  currency: string;
  deliveryFeeCents: number;
  deliveryZoneName: string | null;
  fulfillmentMethod: FulfillmentMethod;
  items: CartItem[];
  storeName: string;
  subtotalCents: number;
  totalCents: number;
  whatsappNumber: string;
  onBack: () => void;
};

const initialCustomer: CheckoutCustomer = {
  addressComplement: '',
  addressNeighborhood: '',
  addressNumber: '',
  addressStreet: '',
  name: '',
  notes: '',
  phone: '',
};

function formatPrice(value: number, currency: string) {
  return new Intl.NumberFormat('pt-BR', {
    currency,
    style: 'currency',
  }).format(value / 100);
}

export function CheckoutForm({
  currency,
  deliveryFeeCents,
  deliveryZoneName,
  fulfillmentMethod,
  items,
  onBack,
  storeName,
  subtotalCents,
  totalCents,
  whatsappNumber,
}: CheckoutFormProps) {
  const [customer, setCustomer] = useState(initialCustomer);
  const [errors, setErrors] = useState<CheckoutErrors>({});

  function updateField(field: keyof CheckoutCustomer, value: string) {
    setCustomer((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateCheckoutCustomer(customer, fulfillmentMethod);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    const message = buildWhatsAppOrderMessage({
      currency,
      customer,
      deliveryFeeCents,
      deliveryZoneName,
      fulfillmentMethod,
      items,
      storeName,
      subtotalCents,
      totalCents,
    });
    const url = buildWhatsAppOrderUrl(whatsappNumber, message);
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  return (
    <form className="checkout-form" noValidate onSubmit={submitOrder}>
      <button className="checkout-back" type="button" onClick={onBack}>
        <ArrowLeft aria-hidden="true" />
        Voltar ao pedido
      </button>

      <section className="checkout-section" aria-labelledby="customer-title">
        <div>
          <p className="eyebrow">Identificação</p>
          <h3 id="customer-title">Seus dados</h3>
        </div>

        <label>
          <span>Nome *</span>
          <input
            autoFocus
            autoComplete="name"
            value={customer.name}
            onChange={(event) => updateField('name', event.target.value)}
          />
          {errors.name ? <small role="alert">{errors.name}</small> : null}
        </label>

        <label>
          <span>Telefone (opcional)</span>
          <input
            autoComplete="tel"
            inputMode="tel"
            value={customer.phone}
            onChange={(event) => updateField('phone', event.target.value)}
          />
        </label>
      </section>

      {fulfillmentMethod === 'delivery' ? (
        <section className="checkout-section" aria-labelledby="address-title">
          <div>
            <p className="eyebrow">Entrega</p>
            <h3 id="address-title">Endereço</h3>
          </div>

          <label>
            <span>Rua *</span>
            <input
              autoComplete="address-line1"
              value={customer.addressStreet}
              onChange={(event) => updateField('addressStreet', event.target.value)}
            />
            {errors.addressStreet ? <small role="alert">{errors.addressStreet}</small> : null}
          </label>

          <div className="checkout-fields">
            <label>
              <span>Número *</span>
              <input
                autoComplete="address-line2"
                value={customer.addressNumber}
                onChange={(event) => updateField('addressNumber', event.target.value)}
              />
              {errors.addressNumber ? <small role="alert">{errors.addressNumber}</small> : null}
            </label>
            <label>
              <span>Complemento</span>
              <input
                value={customer.addressComplement}
                onChange={(event) => updateField('addressComplement', event.target.value)}
              />
            </label>
          </div>

          <label>
            <span>Bairro *</span>
            <input
              autoComplete="address-level3"
              value={customer.addressNeighborhood}
              onChange={(event) => updateField('addressNeighborhood', event.target.value)}
            />
            {errors.addressNeighborhood ? (
              <small role="alert">{errors.addressNeighborhood}</small>
            ) : null}
          </label>
        </section>
      ) : null}

      <section className="checkout-section" aria-labelledby="notes-title">
        <div>
          <p className="eyebrow">Últimos detalhes</p>
          <h3 id="notes-title">Observações</h3>
        </div>
        <label>
          <span>Algo que a loja precisa saber?</span>
          <textarea
            maxLength={500}
            rows={3}
            value={customer.notes}
            onChange={(event) => updateField('notes', event.target.value)}
          />
        </label>
      </section>

      <section className="checkout-review" aria-label="Resumo final">
        <div>
          <span>{items.reduce((total, item) => total + item.selection.quantity, 0)} itens</span>
          <strong>{fulfillmentMethod === 'delivery' ? 'Entrega' : 'Retirada'}</strong>
        </div>
        <ul className="checkout-review__items">
          {items.map((item) => {
            const options = item.selection.modifiers.flatMap((group) =>
              group.options.map((option) => option.name),
            );

            return (
              <li key={item.id}>
                <div>
                  <strong>
                    {item.selection.quantity}x {item.selection.productName}
                  </strong>
                  {item.selection.variant ? <span>{item.selection.variant.name}</span> : null}
                  {options.length > 0 ? <span>{options.join(', ')}</span> : null}
                </div>
                <strong>{formatPrice(item.selection.totalPriceCents, currency)}</strong>
              </li>
            );
          })}
        </ul>
        <div>
          <span>Subtotal</span>
          <strong>{formatPrice(subtotalCents, currency)}</strong>
        </div>
        {fulfillmentMethod === 'delivery' ? (
          <div>
            <span>Entrega</span>
            <strong>{formatPrice(deliveryFeeCents, currency)}</strong>
          </div>
        ) : null}
        <div className="checkout-review__total">
          <span>Total</span>
          <strong>{formatPrice(totalCents, currency)}</strong>
        </div>
      </section>

      <Button className="checkout-submit" type="submit">
        <MessageCircle aria-hidden="true" />
        Enviar pedido pelo WhatsApp
      </Button>
      <p className="checkout-disclaimer">
        Ao continuar, o WhatsApp será aberto com o pedido pronto para você revisar e enviar.
      </p>
    </form>
  );
}
