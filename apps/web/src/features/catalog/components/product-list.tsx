import { useEffect } from 'react';

import { Section } from '../../../components/layout/section';
import type { CatalogProduct } from '../product-selection';
import type { PublicCatalog } from '../types';
import { ProductCard } from './product-card';

type ProductListProps = {
  categories: PublicCatalog['categories'];
  currency: string;
  onCategoryVisible: (categoryId: string) => void;
  onProductSelect: (product: CatalogProduct) => void;
};

export function ProductList({
  categories,
  currency,
  onCategoryVisible,
  onProductSelect,
}: ProductListProps) {
  useEffect(() => {
    const sections = categories
      .map((category) => document.getElementById(`category-${category.id}`))
      .filter((section): section is HTMLElement => section !== null);

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntry = entries
          .filter((entry) => entry.isIntersecting)
          .sort((first, second) => second.intersectionRatio - first.intersectionRatio)[0];

        if (visibleEntry) {
          onCategoryVisible(visibleEntry.target.id.replace('category-', ''));
        }
      },
      {
        rootMargin: '-25% 0px -60% 0px',
        threshold: [0, 0.25, 0.5],
      },
    );

    sections.forEach((section) => observer.observe(section));

    return () => observer.disconnect();
  }, [categories, onCategoryVisible]);

  return categories.map((category) => (
    <Section
      description={category.description}
      id={`category-${category.id}`}
      key={category.id}
      title={category.name}
    >
      <div className="product-grid">
        {category.products.map((product) => (
          <ProductCard
            currency={currency}
            key={product.id}
            product={product}
            onSelect={onProductSelect}
          />
        ))}
      </div>
    </Section>
  ));
}
