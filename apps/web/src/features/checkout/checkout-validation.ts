import { z } from 'zod';

import type { FulfillmentMethod } from '../commerce/commercial-rules';
import type { CheckoutCustomer } from './build-whatsapp-order-message';

const checkoutCustomerSchema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome.').max(100),
  phone: z.string().trim().max(30),
  addressStreet: z.string().trim().max(160),
  addressNumber: z.string().trim().max(30),
  addressComplement: z.string().trim().max(100),
  addressNeighborhood: z.string().trim().max(100),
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
    if (!customer.addressStreet.trim()) {
      errors.addressStreet = 'Informe a rua.';
    }
    if (!customer.addressNumber.trim()) {
      errors.addressNumber = 'Informe o número.';
    }
    if (!customer.addressNeighborhood.trim()) {
      errors.addressNeighborhood = 'Informe o bairro.';
    }
  }

  return errors;
}
