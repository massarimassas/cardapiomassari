import type { ProductVariant } from '../product-selection';

type VariantSelectorProps = {
  currency: string;
  error?: string;
  onChange: (variantId: string) => void;
  selectedVariantId: string | null;
  variants: ProductVariant[];
};

function formatPrice(value: number, currency: string) {
  return new Intl.NumberFormat('pt-BR', {
    currency,
    style: 'currency',
  }).format(value / 100);
}

export function VariantSelector({
  currency,
  error,
  onChange,
  selectedVariantId,
  variants,
}: VariantSelectorProps) {
  if (variants.length === 0) {
    return null;
  }

  return (
    <fieldset className="selection-group" aria-describedby={error ? 'variant-error' : undefined}>
      <legend>
        <span>Escolha o tamanho</span>
        <small>Obrigatório</small>
      </legend>

      <div className="selection-options">
        {variants.map((variant) => (
          <label className="selection-option" key={variant.id}>
            <input
              checked={selectedVariantId === variant.id}
              name="product-variant"
              type="radio"
              value={variant.id}
              onChange={() => onChange(variant.id)}
            />
            <span>
              <strong>{variant.name}</strong>
              <small>{formatPrice(variant.price_cents, currency)}</small>
            </span>
          </label>
        ))}
      </div>

      {error ? (
        <p className="selection-error" id="variant-error">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
