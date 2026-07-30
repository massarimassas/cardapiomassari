import { X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { Button } from '../../../components/ui/button';
import { QuantitySelector } from '../../../components/ui/quantity-selector';
import {
  calculateProductSelection,
  hasSelectionErrors,
  type CatalogProduct,
  type ProductSelection,
  type SelectedOptions,
  type SelectionErrors,
  validateProductSelection,
} from '../product-selection';
import { getCatalogMediaUrl } from '../utils/get-catalog-media-url';
import { ModifierGroupSelector } from './modifier-group-selector';
import { VariantSelector } from './variant-selector';

type ProductSheetProps = {
  currency: string;
  initialSelection?: ProductSelection;
  onClose: () => void;
  onConfirm: (selection: ProductSelection) => void;
  product: CatalogProduct;
  submitLabel?: string;
};

function formatPrice(value: number, currency: string) {
  return new Intl.NumberFormat('pt-BR', {
    currency,
    style: 'currency',
  }).format(value / 100);
}

export function ProductSheet({
  currency,
  initialSelection,
  onClose,
  onConfirm,
  product,
  submitLabel = 'Adicionar ao pedido',
}: ProductSheetProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    initialSelection?.variant?.id ?? null,
  );
  const [selectedOptions, setSelectedOptions] = useState<SelectedOptions>(() =>
    Object.fromEntries(
      (initialSelection?.modifiers ?? []).map((group) => [
        group.groupId,
        group.options.map((option) => option.id),
      ]),
    ),
  );
  const [quantity, setQuantity] = useState(initialSelection?.quantity ?? 1);
  const [errors, setErrors] = useState<SelectionErrors>({ modifierGroups: {} });
  const imageUrl = product.image_path ? getCatalogMediaUrl(product.image_path) : null;
  const selection = useMemo(
    () => calculateProductSelection(product, selectedVariantId, selectedOptions, quantity),
    [product, quantity, selectedOptions, selectedVariantId],
  );

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    window.addEventListener('keydown', closeOnEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [onClose]);

  function updateModifier(groupId: string, optionId: string, selected: boolean) {
    setSelectedOptions((currentOptions) => {
      const groupOptions = currentOptions[groupId] ?? [];

      return {
        ...currentOptions,
        [groupId]: selected
          ? [...groupOptions, optionId]
          : groupOptions.filter((currentOptionId) => currentOptionId !== optionId),
      };
    });
    setErrors((currentErrors) => {
      const remainingGroupErrors = { ...currentErrors.modifierGroups };
      delete remainingGroupErrors[groupId];

      return {
        ...currentErrors,
        modifierGroups: remainingGroupErrors,
      };
    });
  }

  function confirmSelection() {
    const nextErrors = validateProductSelection(
      product,
      selectedVariantId,
      selectedOptions,
      quantity,
    );
    setErrors(nextErrors);

    if (!hasSelectionErrors(nextErrors)) {
      onConfirm(selection);
    }
  }

  return (
    <div className="product-sheet" role="presentation">
      <button
        aria-label="Fechar personalização"
        className="product-sheet__backdrop"
        type="button"
        onClick={onClose}
      />

      <section
        aria-labelledby="product-sheet-title"
        aria-modal="true"
        className="product-sheet__panel"
        role="dialog"
      >
        <header className="product-sheet__header">
          <div className="product-sheet__media">
            {imageUrl ? (
              <img alt="" src={imageUrl} />
            ) : (
              <span aria-hidden="true">{product.name.slice(0, 1)}</span>
            )}
          </div>
          <div>
            <p className="eyebrow">Personalize seu pedido</p>
            <h2 id="product-sheet-title">{product.name}</h2>
            {product.description ? <p>{product.description}</p> : null}
          </div>
          <button
            aria-label="Fechar personalização"
            autoFocus
            className="product-sheet__close"
            type="button"
            onClick={onClose}
          >
            <X aria-hidden="true" />
          </button>
        </header>

        <div className="product-sheet__content">
          <VariantSelector
            currency={currency}
            error={errors.variant}
            selectedVariantId={selectedVariantId}
            variants={product.variants}
            onChange={(variantId) => {
              setSelectedVariantId(variantId);
              setErrors((currentErrors) => ({
                ...currentErrors,
                variant: undefined,
              }));
            }}
          />

          {product.modifier_groups.map((group) => (
            <ModifierGroupSelector
              currency={currency}
              error={errors.modifierGroups[group.id]}
              group={group}
              key={group.id}
              selectedOptionIds={selectedOptions[group.id] ?? []}
              onChange={(optionId, selected) => updateModifier(group.id, optionId, selected)}
            />
          ))}
        </div>

        <footer className="product-sheet__footer">
          <QuantitySelector quantity={quantity} onChange={setQuantity} />
          <Button className="product-sheet__confirm" onClick={confirmSelection}>
            <span>{submitLabel}</span>
            <strong>
              {product.variants.length > 0 && selectedVariantId === null
                ? 'Selecione o tamanho'
                : formatPrice(selection.totalPriceCents, currency)}
            </strong>
          </Button>
        </footer>
      </section>
    </div>
  );
}
