import { Layers3, Plus } from 'lucide-react';

import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import type { CatalogProduct } from '../product-selection';
import { getCatalogMediaUrl } from '../utils/get-catalog-media-url';
import { PriceDisplay } from './price-display';

type ProductCardProps = {
  currency: string;
  onSelect: (product: CatalogProduct) => void;
  product: CatalogProduct;
};

export function ProductCard({ currency, onSelect, product }: ProductCardProps) {
  const imageUrl = product.image_path ? getCatalogMediaUrl(product.image_path) : null;
  const optionCount = product.modifier_groups.reduce(
    (total, group) => total + group.options.length,
    0,
  );

  return (
    <Card className="product-card">
      <div className="product-card__media">
        {imageUrl ? (
          <img alt={product.name} loading="lazy" src={imageUrl} />
        ) : (
          <span aria-hidden="true">{product.name.slice(0, 1)}</span>
        )}
      </div>

      <div className="product-card__body">
        <div className="product-card__heading">
          <div>
            <h3>{product.name}</h3>
            {product.description ? <p>{product.description}</p> : null}
          </div>
          <PriceDisplay currency={currency} product={product} />
        </div>

        <div className="product-card__meta">
          <div>
            {product.variants.length > 0 ? (
              <span>
                <Layers3 aria-hidden="true" />
                {product.variants.length} tamanhos
              </span>
            ) : null}
            {optionCount > 0 ? (
              <span>
                <Plus aria-hidden="true" />
                {optionCount} adicionais
              </span>
            ) : null}
          </div>
          <Button
            aria-label={`Personalizar ${product.name}`}
            className="product-card__action"
            variant="secondary"
            onClick={() => onSelect(product)}
          >
            {product.variants.length > 0 || optionCount > 0 ? 'Personalizar' : 'Escolher'}
          </Button>
        </div>
      </div>
    </Card>
  );
}
