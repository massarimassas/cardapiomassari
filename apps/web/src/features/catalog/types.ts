import { z } from 'zod';

const uuidSchema = z.uuid();
const nullableTextSchema = z.string().nullable();
const nonnegativeIntegerSchema = z.int().nonnegative();

const modifierOptionSchema = z.object({
  id: uuidSchema,
  name: z.string(),
  price_delta_cents: nonnegativeIntegerSchema,
});

const modifierGroupSchema = z.object({
  id: uuidSchema,
  name: z.string(),
  description: nullableTextSchema,
  min_selections: nonnegativeIntegerSchema,
  max_selections: nonnegativeIntegerSchema,
  options: z.array(modifierOptionSchema),
});

const productVariantSchema = z.object({
  id: uuidSchema,
  name: z.string(),
  price_cents: nonnegativeIntegerSchema,
  compare_at_price_cents: nonnegativeIntegerSchema.nullable(),
  is_default: z.boolean(),
});

const productSchema = z.object({
  id: uuidSchema,
  slug: z.string(),
  name: z.string(),
  description: nullableTextSchema,
  base_price_cents: nonnegativeIntegerSchema.nullable(),
  image_path: nullableTextSchema,
  variants: z.array(productVariantSchema),
  modifier_groups: z.array(modifierGroupSchema),
});

const categorySchema = z.object({
  id: uuidSchema,
  slug: z.string(),
  name: z.string(),
  description: nullableTextSchema,
  products: z.array(productSchema),
});

const businessHourSchema = z.object({
  id: uuidSchema,
  day_of_week: z.int().min(1).max(7),
  opens_at: z.string(),
  closes_at: z.string(),
  closes_next_day: z.boolean(),
});

const deliveryZoneSchema = z.object({
  id: uuidSchema,
  slug: z.string(),
  name: z.string(),
  description: nullableTextSchema,
  delivery_fee_cents: nonnegativeIntegerSchema,
  minimum_order_cents: nonnegativeIntegerSchema,
  estimated_delivery_min_minutes: z.int().positive().nullable(),
  estimated_delivery_max_minutes: z.int().positive().nullable(),
});

export const publicCatalogSchema = z.object({
  contract_version: z.literal(1),
  catalog_version: z.int().positive(),
  store: z.object({
    id: uuidSchema,
    slug: z.string(),
    name: z.string(),
    timezone: z.string(),
    currency: z.string(),
  }),
  settings: z.object({
    operation_mode: z.enum(['schedule', 'open', 'closed']),
    whatsapp_number: z.string(),
    closed_message: nullableTextSchema,
    minimum_order_cents: nonnegativeIntegerSchema,
    pickup_enabled: z.boolean(),
    delivery_enabled: z.boolean(),
    coverage_intro: nullableTextSchema,
    address_text: nullableTextSchema,
    latitude: z.number().nullable(),
    longitude: z.number().nullable(),
  }),
  business_hours: z.array(businessHourSchema),
  delivery_zones: z.array(deliveryZoneSchema),
  categories: z.array(categorySchema),
});

export type PublicCatalog = z.infer<typeof publicCatalogSchema>;
