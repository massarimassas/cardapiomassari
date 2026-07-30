import type { CartItem } from '../cart/types';
import type { FulfillmentMethod } from '../commerce/commercial-rules';

export type CheckoutCustomer = {
  addressCity: string;
  addressComplement: string;
  addressNeighborhood: string;
  addressNumber: string;
  addressPostalCode: string;
  addressStreet: string;
  name: string;
  notes: string;
  paymentCardType: '' | 'credit' | 'debit';
  paymentChangeFor: string;
  paymentMethod: '' | 'pix' | 'cash' | 'card';
  phone: string;
};

type WhatsAppOrderInput = {
  currency: string;
  customer: CheckoutCustomer;
  deliveryFeeCents: number;
  deliveryZoneName: string | null;
  fulfillmentMethod: FulfillmentMethod;
  items: CartItem[];
  storeName: string;
  subtotalCents: number;
  totalCents: number;
};

function formatPrice(value: number, currency: string) {
  return new Intl.NumberFormat('pt-BR', {
    currency,
    style: 'currency',
  }).format(value / 100);
}

function buildItemLines(item: CartItem, index: number, currency: string) {
  const lines = [`${index + 1}. ${item.selection.quantity}x ${item.selection.productName}`];

  if (item.selection.variant) {
    lines.push(`   • ${item.selection.variant.name}`);
  }

  for (const group of item.selection.modifiers) {
    if (group.options.length > 0) {
      lines.push(
        `   • ${group.groupName}: ${group.options.map((option) => option.name).join(', ')}`,
      );
    }
  }

  lines.push(`   ${formatPrice(item.selection.totalPriceCents, currency)}`);
  return lines;
}

function getPaymentDescription(customer: CheckoutCustomer) {
  if (customer.paymentMethod === 'pix') {
    return ['*Pagamento:* PIX'];
  }

  if (customer.paymentMethod === 'cash') {
    const lines = ['*Pagamento:* Dinheiro'];
    lines.push(
      customer.paymentChangeFor.trim()
        ? `*Troco para:* ${customer.paymentChangeFor.trim()}`
        : '*Troco:* Não precisa',
    );
    return lines;
  }

  return [
    `*Pagamento:* Cartão de ${
      customer.paymentCardType === 'credit' ? 'crédito' : 'débito'
    }`,
  ];
}

export function buildWhatsAppOrderMessage({
  currency,
  customer,
  deliveryFeeCents,
  deliveryZoneName,
  fulfillmentMethod,
  items,
  storeName,
  subtotalCents,
  totalCents,
}: WhatsAppOrderInput) {
  const lines = [`*Novo pedido — ${storeName}*`, '', `*Cliente:* ${customer.name}`];

  if (customer.phone.trim()) {
    lines.push(`*Telefone:* ${customer.phone.trim()}`);
  }

  lines.push(`*Modalidade:* ${fulfillmentMethod === 'delivery' ? 'Entrega' : 'Retirada'}`);

  if (fulfillmentMethod === 'delivery') {
    lines.push(`*CEP:* ${customer.addressPostalCode.trim()}`);
    lines.push(`*Endereço:* ${customer.addressStreet.trim()}, ${customer.addressNumber.trim()}`);

    if (customer.addressComplement.trim()) {
      lines.push(`*Complemento:* ${customer.addressComplement.trim()}`);
    }

    lines.push(`*Bairro:* ${customer.addressNeighborhood.trim()}`);
    lines.push(`*Cidade:* ${customer.addressCity.trim()}`);

    if (deliveryZoneName) {
      lines.push(`*Região:* ${deliveryZoneName}`);
    }
  }

  lines.push('', '*Itens:*');

  items.forEach((item, index) => {
    lines.push(...buildItemLines(item, index, currency));
  });

  lines.push('', `*Subtotal:* ${formatPrice(subtotalCents, currency)}`);

  if (fulfillmentMethod === 'delivery') {
    lines.push(`*Entrega:* ${formatPrice(deliveryFeeCents, currency)}`);
  }

  lines.push(`*Total:* ${formatPrice(totalCents, currency)}`);
  lines.push('', ...getPaymentDescription(customer));

  if (customer.notes.trim()) {
    lines.push('', `*Observações:* ${customer.notes.trim()}`);
  }

  return lines.join('\n');
}

export function buildWhatsAppOrderUrl(whatsappNumber: string, message: string) {
  const normalizedNumber = whatsappNumber.replace(/\D/g, '');
  return `https://wa.me/${normalizedNumber}?text=${encodeURIComponent(message)}`;
}
