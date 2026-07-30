import { useContext } from 'react';

import { CartContext } from './cart-context';

export function useCart() {
  const cart = useContext(CartContext);

  if (!cart) {
    throw new Error('useCart deve ser utilizado dentro de CartProvider.');
  }

  return cart;
}
