import type { PublicCatalog } from './types';

export type CatalogProduct = PublicCatalog['categories'][number]['products'][number];
export type ProductVariant = CatalogProduct['variants'][number];
export type ModifierGroup = CatalogProduct['modifier_groups'][number];
export type ModifierOption = ModifierGroup['options'][number];

export type ProductSelection = {
  productId: string;
  productName: string;
  quantity: number;
  variant: ProductVariant | null;
  modifiers: Array<{
    groupId: string;
    groupName: string;
    options: ModifierOption[];
  }>;
  unitPriceCents: number;
  totalPriceCents: number;
};

export type SelectedOptions = Record<string, string[]>;

export type SelectionErrors = {
  modifierGroups: Record<string, string>;
  variant?: string;
};

function getSelectedVariant(product: CatalogProduct, variantId: string | null) {
  return product.variants.find((variant) => variant.id === variantId) ?? null;
}

export function calculateProductSelection(
  product: CatalogProduct,
  variantId: string | null,
  selectedOptions: SelectedOptions,
  quantity: number,
): ProductSelection {
  const variant = getSelectedVariant(product, variantId);
  const modifiers = product.modifier_groups.map((group) => ({
    groupId: group.id,
    groupName: group.name,
    options: group.options.filter((option) =>
      (selectedOptions[group.id] ?? []).includes(option.id),
    ),
  }));
  const modifierPriceCents = modifiers.reduce(
    (total, group) =>
      total +
      group.options.reduce((groupTotal, option) => groupTotal + option.price_delta_cents, 0),
    0,
  );
  const basePriceCents = variant?.price_cents ?? product.base_price_cents ?? 0;
  const unitPriceCents = basePriceCents + modifierPriceCents;

  return {
    productId: product.id,
    productName: product.name,
    quantity,
    variant,
    modifiers,
    unitPriceCents,
    totalPriceCents: unitPriceCents * quantity,
  };
}

export function validateProductSelection(
  product: CatalogProduct,
  variantId: string | null,
  selectedOptions: SelectedOptions,
  quantity: number,
): SelectionErrors {
  const errors: SelectionErrors = {
    modifierGroups: {},
  };

  if (product.variants.length > 0 && getSelectedVariant(product, variantId) === null) {
    errors.variant = 'Escolha um tamanho para continuar.';
  }

  for (const group of product.modifier_groups) {
    const selectionCount = selectedOptions[group.id]?.length ?? 0;

    if (selectionCount < group.min_selections) {
      errors.modifierGroups[group.id] =
        group.min_selections === 1
          ? 'Escolha pelo menos uma opção.'
          : `Escolha pelo menos ${group.min_selections} opções.`;
    } else if (selectionCount > group.max_selections) {
      errors.modifierGroups[group.id] = `Escolha no máximo ${group.max_selections} opções.`;
    }
  }

  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    errors.modifierGroups.quantity = 'A quantidade deve estar entre 1 e 99.';
  }

  return errors;
}

export function hasSelectionErrors(errors: SelectionErrors) {
  return errors.variant !== undefined || Object.keys(errors.modifierGroups).length > 0;
}
