import type { ChangeEvent } from 'react';

import type { DeliveryAddress, DeliveryQuote } from '../delivery-quote';
import { formatPostalCode, normalizePostalCode } from '../delivery-quote';

type DeliveryAddressFormProps = {
  address: DeliveryAddress;
  quote: DeliveryQuote;
  onAddressChange: (address: DeliveryAddress) => void;
  onCalculate: () => void;
};

export function DeliveryAddressForm({
  address,
  onAddressChange,
  onCalculate,
  quote,
}: DeliveryAddressFormProps) {
  function updateField(field: keyof DeliveryAddress) {
    return (event: ChangeEvent<HTMLInputElement>) => {
      const value =
        field === 'postalCode' ? formatPostalCode(event.target.value) : event.target.value;
      onAddressChange(
        field === 'postalCode'
          ? {
              ...address,
              city: '',
              neighborhood: '',
              postalCode: value,
              street: '',
            }
          : { ...address, [field]: value },
      );
    };
  }

  return (
    <div className="delivery-address">
      <div>
        <p className="eyebrow">Calcular entrega</p>
        <h3>Onde você está?</h3>
        <p>Informe o CEP para calcularmos automaticamente a taxa.</p>
      </div>

      <div className="delivery-address__postal-field">
        <label htmlFor="delivery-postal-code">CEP *</label>
        <div className="delivery-address__postal-code">
          <input
            autoComplete="postal-code"
            id="delivery-postal-code"
            inputMode="numeric"
            placeholder="00000-000"
            value={address.postalCode}
            onBlur={() => {
              if (
                normalizePostalCode(address.postalCode).length === 8 &&
                quote.status === 'idle'
              ) {
                onCalculate();
              }
            }}
            onChange={updateField('postalCode')}
          />
          <button
            disabled={quote.status === 'loading'}
            type="button"
            onClick={onCalculate}
          >
            {quote.status === 'loading' ? 'Calculando…' : 'Calcular'}
          </button>
        </div>
      </div>

      {address.street || address.neighborhood || address.city ? (
        <div className="delivery-address__resolved">
          <strong>{address.street || 'Endereço localizado'}</strong>
          <span>
            {[address.neighborhood, address.city].filter(Boolean).join(' · ')}
          </span>
        </div>
      ) : null}

      <div className="delivery-address__fields">
        <label>
          <span>Número *</span>
          <input
            autoComplete="address-line2"
            value={address.number}
            onChange={updateField('number')}
          />
        </label>
        <label>
          <span>Complemento</span>
          <input value={address.complement} onChange={updateField('complement')} />
        </label>
      </div>

      {quote.status === 'ready' ? (
        <p className="delivery-address__status is-ready" role="status">
          Taxa calculada para {quote.distanceKm.toFixed(1).replace('.', ',')} km.
        </p>
      ) : null}
      {quote.status === 'error' ? (
        <p className="delivery-address__status is-error" role="alert">
          {quote.message}
        </p>
      ) : null}
      <small className="delivery-address__attribution">
        Endereço e coordenadas por BrasilAPI/OpenStreetMap.
      </small>
    </div>
  );
}
