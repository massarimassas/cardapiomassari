import type { PropsWithChildren } from 'react';

import { CartProvider } from '../../features/cart/cart-provider';
import { QueryProvider } from './query-provider';

export function AppProvider({ children }: PropsWithChildren) {
  return (
    <QueryProvider>
      <CartProvider>{children}</CartProvider>
    </QueryProvider>
  );
}
