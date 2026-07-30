import { createContext } from 'react';

import type { ProductSelection } from '../catalog/product-selection';
import type { CartItem } from './types';

export type CartContextValue = {
  addItem: (selection: ProductSelection) => void;
  clearCart: () => void;
  itemCount: number;
  items: CartItem[];
  removeItem: (itemId: string) => void;
  subtotalCents: number;
  updateItem: (itemId: string, selection: ProductSelection) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
};

export const CartContext = createContext<CartContextValue | null>(null);
