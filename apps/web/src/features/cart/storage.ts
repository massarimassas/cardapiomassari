import { persistedCartSchema, type CartItem } from './types';
import { env } from '../../lib/env';

const storageKey = `massari:cart:v1:${env.storeSlug}`;

export function loadCart(): CartItem[] {
  try {
    const storedCart = window.localStorage.getItem(storageKey);

    if (!storedCart) {
      return [];
    }

    const parsedCart = persistedCartSchema.safeParse(JSON.parse(storedCart));

    if (!parsedCart.success) {
      window.localStorage.removeItem(storageKey);
      return [];
    }

    return parsedCart.data.items;
  } catch {
    return [];
  }
}

export function saveCart(items: CartItem[]) {
  try {
    window.localStorage.setItem(
      storageKey,
      JSON.stringify({
        version: 1,
        items,
      }),
    );
  } catch {
    // The cart remains usable in memory when storage is unavailable.
  }
}
