import type { PublicCatalog } from '../types';

type CategoryTabsProps = {
  activeCategoryId: string | null;
  categories: PublicCatalog['categories'];
  onSelect: (categoryId: string) => void;
};

export function CategoryTabs({ activeCategoryId, categories, onSelect }: CategoryTabsProps) {
  return (
    <nav className="category-tabs" aria-label="Categorias do cardápio">
      {categories.map((category) => {
        const isActive = category.id === activeCategoryId;

        return (
          <button
            aria-current={isActive ? 'true' : undefined}
            className="category-tabs__item"
            key={category.id}
            type="button"
            onClick={() => onSelect(category.id)}
          >
            {category.name}
            <span>{category.products.length}</span>
          </button>
        );
      })}
    </nav>
  );
}
