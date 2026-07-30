import { useCallback, useEffect, useMemo, useState, type PropsWithChildren } from 'react';

import type { ProductSelection } from '../catalog/product-selection';
import { CartContext, type CartContextValue } from './cart-context';
import { loadCart, saveCart } from './storage';
import type { CartItem } from './types';

export function CartProvider({ children }: PropsWithChildren) {
  const [items, setItems] = useState<CartItem[]>(loadCart);

  useEffect(() => {
    saveCart(items);
  }, [items]);

  const addItem = useCallback((selection: ProductSelection) => {
    setItems((currentItems) => [
      ...currentItems,
      {
        id: crypto.randomUUID(),
        selection,
      },
    ]);
  }, []);

  const removeItem = useCallback((itemId: string) => {
    setItems((currentItems) => currentItems.filter((item) => item.id !== itemId));
  }, []);

  const updateItem = useCallback((itemId: string, selection: ProductSelection) => {
    setItems((currentItems) =>
      currentItems.map((item) => (item.id === itemId ? { ...item, selection } : item)),
    );
  }, []);

  const updateQuantity = useCallback((itemId: string, quantity: number) => {
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      return;
    }

    setItems((currentItems) =>
      currentItems.map((item) =>
        item.id === itemId
          ? {
              ...item,
              selection: {
                ...item.selection,
                quantity,
                totalPriceCents: item.selection.unitPriceCents * quantity,
              },
            }
          : item,
      ),
    );
  }, []);

  const clearCart = useCallback(() => setItems([]), []);
  const value = useMemo<CartContextValue>(
    () => ({
      addItem,
      clearCart,
      itemCount: items.reduce((total, item) => total + item.selection.quantity, 0),
      items,
      removeItem,
      subtotalCents: items.reduce((total, item) => total + item.selection.totalPriceCents, 0),
      updateItem,
      updateQuantity,
    }),
    [addItem, clearCart, items, removeItem, updateItem, updateQuantity],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
