import { useState } from 'react';

import { Container } from '../components/layout/container';
import { CartDrawer } from '../features/cart/components/cart-drawer';
import { CartTrigger } from '../features/cart/components/cart-trigger';
import type { CartItem } from '../features/cart/types';
import { useCart } from '../features/cart/use-cart';
import { CategoryTabs } from '../features/catalog/components/category-tabs';
import { ProductList } from '../features/catalog/components/product-list';
import { ProductSheet } from '../features/catalog/components/product-sheet';
import { StoreHeader } from '../features/catalog/components/store-header';
import { useCatalog } from '../features/catalog/hooks/use-catalog';
import type { CatalogProduct, ProductSelection } from '../features/catalog/product-selection';
import { getStoreStatus, type FulfillmentMethod } from '../features/commerce/commercial-rules';
import { useCurrentTime } from '../features/commerce/use-current-time';
import { env } from '../lib/env';

export function App() {
  const catalogQuery = useCatalog(env.storeSlug);
  const cart = useCart();
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<CatalogProduct | null>(null);
  const [confirmedSelection, setConfirmedSelection] = useState<ProductSelection | null>(null);
  const [editingCartItem, setEditingCartItem] = useState<CartItem | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [fulfillmentMethod, setFulfillmentMethod] = useState<FulfillmentMethod | null>(null);
  const [selectedDeliveryZoneId, setSelectedDeliveryZoneId] = useState<string | null>(null);
  const now = useCurrentTime();

  if (catalogQuery.isPending) {
    return (
      <main className="app-state" aria-live="polite">
        <span className="loading-mark" aria-hidden="true" />
        <p>Preparando o cardápio...</p>
      </main>
    );
  }

  if (catalogQuery.isError) {
    return (
      <main className="app-state">
        <p className="eyebrow">Algo não saiu como esperado</p>
        <h1>Não foi possível carregar o cardápio.</h1>
        <p>{catalogQuery.error.message}</p>
        <button
          className="button button--primary"
          type="button"
          onClick={() => void catalogQuery.refetch()}
        >
          Tentar novamente
        </button>
      </main>
    );
  }

  if (catalogQuery.data === null) {
    return (
      <main className="app-state">
        <p className="eyebrow">Massari</p>
        <h1>Esta loja não está disponível no momento.</h1>
      </main>
    );
  }

  const catalog = catalogQuery.data;
  const selectedCategoryId = activeCategoryId ?? catalog.categories[0]?.id ?? null;
  const storeStatus = getStoreStatus(
    catalog.settings,
    catalog.business_hours,
    catalog.store.timezone,
    now,
  );

  function selectCategory(categoryId: string) {
    setActiveCategoryId(categoryId);
    document.getElementById(`category-${categoryId}`)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }

  return (
    <main>
      <StoreHeader store={catalog.store} settings={catalog.settings} status={storeStatus} />

      <div className="category-navigation">
        <Container className="category-navigation__content">
          <CategoryTabs
            categories={catalog.categories}
            activeCategoryId={selectedCategoryId}
            onSelect={selectCategory}
          />
          <CartTrigger onClick={() => setIsCartOpen(true)} />
        </Container>
      </div>

      <Container className="catalog-content">
        <ProductList
          categories={catalog.categories}
          currency={catalog.store.currency}
          onCategoryVisible={setActiveCategoryId}
          onProductSelect={(product) => {
            setEditingCartItem(null);
            setSelectedProduct(product);
          }}
        />
      </Container>

      {selectedProduct ? (
        <ProductSheet
          currency={catalog.store.currency}
          initialSelection={editingCartItem?.selection}
          key={`${selectedProduct.id}-${editingCartItem?.id ?? 'new'}`}
          product={selectedProduct}
          submitLabel={editingCartItem ? 'Atualizar item' : 'Adicionar ao pedido'}
          onClose={() => setSelectedProduct(null)}
          onConfirm={(selection) => {
            if (editingCartItem) {
              cart.updateItem(editingCartItem.id, selection);
            } else {
              cart.addItem(selection);
            }

            setConfirmedSelection(selection);
            setEditingCartItem(null);
            setSelectedProduct(null);
          }}
        />
      ) : null}

      {isCartOpen ? (
        <CartDrawer
          businessHours={catalog.business_hours}
          currency={catalog.store.currency}
          deliveryZones={catalog.delivery_zones}
          fulfillmentMethod={fulfillmentMethod}
          now={now}
          selectedDeliveryZoneId={selectedDeliveryZoneId}
          settings={catalog.settings}
          storeName={catalog.store.name}
          timezone={catalog.store.timezone}
          onClose={() => setIsCartOpen(false)}
          onDeliveryZoneChange={setSelectedDeliveryZoneId}
          onFulfillmentMethodChange={(method) => {
            setFulfillmentMethod(method);
            if (method === 'pickup') {
              setSelectedDeliveryZoneId(null);
            }
          }}
          onEdit={(item) => {
            const product = catalog.categories
              .flatMap((category) => category.products)
              .find((candidate) => candidate.id === item.selection.productId);

            if (product) {
              setEditingCartItem(item);
              setSelectedProduct(product);
              setIsCartOpen(false);
            }
          }}
        />
      ) : null}

      <div aria-live="polite" className="selection-announcement">
        {confirmedSelection
          ? `${confirmedSelection.quantity} × ${confirmedSelection.productName} salvo no pedido.`
          : ''}
      </div>

      <footer className="site-footer">
        <Container>
          <span>{catalog.store.name}</span>
          <span>Cardápio versão {catalog.catalog_version}</span>
        </Container>
      </footer>
    </main>
  );
}
