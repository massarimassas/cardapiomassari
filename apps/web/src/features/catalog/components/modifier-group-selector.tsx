import type { ModifierGroup } from '../product-selection';

type ModifierGroupSelectorProps = {
  currency: string;
  error?: string;
  group: ModifierGroup;
  onChange: (optionId: string, selected: boolean) => void;
  selectedOptionIds: string[];
};

function formatPrice(value: number, currency: string) {
  return new Intl.NumberFormat('pt-BR', {
    currency,
    signDisplay: 'always',
    style: 'currency',
  }).format(value / 100);
}

function getSelectionRule(group: ModifierGroup) {
  if (group.min_selections === group.max_selections) {
    return `Escolha ${group.max_selections}`;
  }

  if (group.min_selections === 0) {
    return `Escolha até ${group.max_selections}`;
  }

  return `Escolha de ${group.min_selections} a ${group.max_selections}`;
}

export function ModifierGroupSelector({
  currency,
  error,
  group,
  onChange,
  selectedOptionIds,
}: ModifierGroupSelectorProps) {
  const reachedLimit = selectedOptionIds.length >= group.max_selections;
  const errorId = `modifier-error-${group.id}`;

  return (
    <fieldset className="selection-group" aria-describedby={error ? errorId : undefined}>
      <legend>
        <span>{group.name}</span>
        <small>{getSelectionRule(group)}</small>
      </legend>
      {group.description ? (
        <p className="selection-group__description">{group.description}</p>
      ) : null}

      <div className="selection-options">
        {group.options.map((option) => {
          const isSelected = selectedOptionIds.includes(option.id);

          return (
            <label className="selection-option" key={option.id}>
              <input
                checked={isSelected}
                disabled={!isSelected && reachedLimit}
                type="checkbox"
                onChange={(event) => onChange(option.id, event.target.checked)}
              />
              <span>
                <strong>{option.name}</strong>
                <small>{formatPrice(option.price_delta_cents, currency)}</small>
              </span>
            </label>
          );
        })}
      </div>

      {error ? (
        <p className="selection-error" id={errorId}>
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
