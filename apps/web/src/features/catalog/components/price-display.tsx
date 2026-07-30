import type { PublicCatalog } from '../types';

type Product = PublicCatalog['categories'][number]['products'][number];

type PriceDisplayProps = {
  currency: string;
  product: Product;
};

function formatPrice(value: number, currency: string) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency,
  }).format(value / 100);
}

export function PriceDisplay({ currency, product }: PriceDisplayProps) {
  if (product.base_price_cents !== null) {
    return (
      <strong className="price-display">{formatPrice(product.base_price_cents, currency)}</strong>
    );
  }

  const lowestVariantPrice = product.variants.reduce<number | null>(
    (lowestPrice, variant) =>
      lowestPrice === null || variant.price_cents < lowestPrice ? variant.price_cents : lowestPrice,
    null,
  );

  if (lowestVariantPrice === null) {
    return <strong className="price-display price-display--muted">Consulte as opções</strong>;
  }

  return (
    <strong className="price-display">
      <span>A partir de</span>
      {formatPrice(lowestVariantPrice, currency)}
    </strong>
  );
}
