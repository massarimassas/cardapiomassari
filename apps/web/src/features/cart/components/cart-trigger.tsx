import { ShoppingBasket } from 'lucide-react';

import { useCart } from '../use-cart';

type CartTriggerProps = {
  onClick: () => void;
};

export function CartTrigger({ onClick }: CartTriggerProps) {
  const { itemCount } = useCart();

  return (
    <button
      aria-label={`Abrir pedido com ${itemCount} ${itemCount === 1 ? 'item' : 'itens'}`}
      className="cart-trigger"
      type="button"
      onClick={onClick}
    >
      <ShoppingBasket aria-hidden="true" />
      <span>Pedido</span>
      <strong>{itemCount}</strong>
    </button>
  );
}
