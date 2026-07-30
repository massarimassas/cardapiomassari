import { Minus, Plus } from 'lucide-react';

type QuantitySelectorProps = {
  compact?: boolean;
  onChange: (quantity: number) => void;
  quantity: number;
};

export function QuantitySelector({ compact = false, onChange, quantity }: QuantitySelectorProps) {
  return (
    <div
      className={`quantity-selector${compact ? ' quantity-selector--compact' : ''}`}
      aria-label="Quantidade"
    >
      <button
        aria-label="Diminuir quantidade"
        disabled={quantity <= 1}
        type="button"
        onClick={() => onChange(quantity - 1)}
      >
        <Minus aria-hidden="true" />
      </button>
      <output aria-live="polite">{quantity}</output>
      <button
        aria-label="Aumentar quantidade"
        disabled={quantity >= 99}
        type="button"
        onClick={() => onChange(quantity + 1)}
      >
        <Plus aria-hidden="true" />
      </button>
    </div>
  );
}
