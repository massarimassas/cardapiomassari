import { z } from 'zod';

import type { ProductSelection } from '../catalog/product-selection';

const nonnegativeIntegerSchema = z.int().nonnegative();

const variantSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  price_cents: nonnegativeIntegerSchema,
  compare_at_price_cents: nonnegativeIntegerSchema.nullable(),
  is_default: z.boolean(),
});

const modifierOptionSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  price_delta_cents: nonnegativeIntegerSchema,
});

const productSelectionSchema: z.ZodType<ProductSelection> = z.object({
  productId: z.uuid(),
  productName: z.string().min(1),
  quantity: z.int().min(1).max(99),
  variant: variantSchema.nullable(),
  modifiers: z.array(
    z.object({
      groupId: z.uuid(),
      groupName: z.string().min(1),
      options: z.array(modifierOptionSchema),
    }),
  ),
  unitPriceCents: nonnegativeIntegerSchema,
  totalPriceCents: nonnegativeIntegerSchema,
});

export const cartItemSchema = z.object({
  id: z.uuid(),
  selection: productSelectionSchema,
});

export const persistedCartSchema = z.object({
  version: z.literal(1),
  items: z.array(cartItemSchema),
});

export type CartItem = z.infer<typeof cartItemSchema>;
export type PersistedCart = z.infer<typeof persistedCartSchema>;
