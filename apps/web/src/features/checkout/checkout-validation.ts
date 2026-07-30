import { z } from 'zod';

import type { FulfillmentMethod } from '../commerce/commercial-rules';
import type { CheckoutCustomer } from './build-whatsapp-order-message';

const checkoutCustomerSchema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome.').max(100),
  paymentCardType: z.enum(['', 'credit', 'debit']),
  paymentChangeFor: z.string().trim().max(30),
  paymentMethod: z.enum(['', 'pix', 'cash', 'card']),
  phone: z.string().trim().max(30),
  addressPostalCode: z.string().trim().max(9),
  addressStreet: z.string().trim().max(160),
  addressNumber: z.string().trim().max(30),
  addressComplement: z.string().trim().max(100),
  addressNeighborhood: z.string().trim().max(100),
  addressCity: z.string().trim().max(100),
  notes: z.string().trim().max(500),
});

export type CheckoutErrors = Partial<Record<keyof CheckoutCustomer, string>>;

export function validateCheckoutCustomer(
  customer: CheckoutCustomer,
  fulfillmentMethod: FulfillmentMethod,
) {
  const result = checkoutCustomerSchema.safeParse(customer);
  const errors: CheckoutErrors = {};

  if (!result.success) {
    for (const issue of result.error.issues) {
      const field = issue.path[0] as keyof CheckoutCustomer | undefined;
      if (field && !errors[field]) {
        errors[field] = issue.message;
      }
    }
  }

  if (fulfillmentMethod === 'delivery') {
    if (!/^\d{5}-?\d{3}$/.test(customer.addressPostalCode.trim())) {
      errors.addressPostalCode = 'Informe um CEP válido.';
    }
    if (!customer.addressStreet.trim()) {
      errors.addressStreet = 'Informe a rua.';
    }
    if (!customer.addressNumber.trim()) {
      errors.addressNumber = 'Informe o número.';
    }
    if (!customer.addressNeighborhood.trim()) {
      errors.addressNeighborhood = 'Informe o bairro.';
    }
    if (!customer.addressCity.trim()) {
      errors.addressCity = 'Informe a cidade.';
    }
  }

  if (!customer.paymentMethod) {
    errors.paymentMethod = 'Escolha a forma de pagamento.';
  }

  if (customer.paymentMethod === 'card' && !customer.paymentCardType) {
    errors.paymentCardType = 'Escolha crédito ou débito.';
  }

  return errors;
}
