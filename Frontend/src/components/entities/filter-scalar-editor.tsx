import { useState } from 'react';

import actions from '@/components/ui/actions.module.css';
import fieldStyles from '@/components/ui/form/field.module.css';
import { filterComparisons } from '@/lib/entities/filter-tree';
import type {
  FilterComparison,
  FilterField,
  FilterMatchConfiguration,
  FilterValue,
  ScalarFilterCondition,
} from '@/types/entity-filters';

import { FilterMatchMenu } from './filter-match-menu';
import styles from './filter-tree-search.module.css';

export function FilterScalarEditor({
  definition,
  condition,
  comparison,
  matching,
  onChange,
  onApply,
  onComparison,
}: {
  definition: FilterField;
  condition: ScalarFilterCondition | null;
  comparison: FilterComparison;
  matching: FilterMatchConfiguration;
  onChange: (condition: ScalarFilterCondition | null) => string | null;
  onApply: () => void;
  onComparison: (comparison: FilterComparison) => string | null;
}) {
  const { label, valueType } = definition;
  const numeric = valueType === 'number' || valueType === 'integer';
  const date = valueType === 'date';
  const source = condition
    ? date
      ? String(condition.value).slice(0, 10)
      : String(condition.value)
    : '';
  const [draft, setDraft] = useState({ source, value: source });
  if (draft.source !== source) setDraft({ source, value: source });
  const value = draft.source === source ? draft.value : source;
  const [error, setError] = useState<string | null>(null);
  const allowed = filterComparisons(definition).map(
    ([comparison]) => comparison,
  );
  const choices = matching.comparisons
    .filter((choice) => allowed.includes(choice.value))
    .map((choice) => ({
      ...choice,
      description:
        definition.comparisonDescriptions?.[choice.value] ?? choice.description,
    }));
  function change(value: FilterValue | null, operation = comparison) {
    const error = onChange(
      value === null
        ? null
        : {
            field: definition.key,
            value,
            ...(operation === 'eq' ? {} : { comparison: operation }),
          },
    );
    setError(error);
    return error;
  }
  function applyNumber() {
    if (!value) return change(null);
    const number = Number(value);
    if (
      Number.isFinite(number) &&
      number >= 0 &&
      (valueType !== 'integer' || Number.isInteger(number))
    )
      return change(number);
  }
  const values = (
    <>
      <input
        type={date ? 'date' : 'number'}
        aria-label={label}
        className={`${fieldStyles.input} ${styles.valueInput}`}
        min={numeric ? '0' : undefined}
        step={numeric ? (valueType === 'integer' ? '1' : 'any') : undefined}
        value={value}
        onChange={(event) => {
          const value = event.currentTarget.value;
          setDraft({ source, value });
          if (date) change(value ? `${value}T00:00:00Z` : null);
        }}
        onBlur={() => {
          if (numeric) applyNumber();
        }}
      />
      {numeric && (
        <button
          type="button"
          className={actions.secondary}
          disabled={
            !value ||
            !Number.isFinite(Number(value)) ||
            Number(value) < 0 ||
            (valueType === 'integer' && !Number.isInteger(Number(value)))
          }
          onClick={() => {
            if (!applyNumber()) onApply();
          }}
        >
          {condition ? 'Apply' : 'Add'}
        </button>
      )}
    </>
  );
  return (
    <FilterMatchMenu
      label={`${label} comparison`}
      choices={choices}
      selected={comparison}
      onChange={(comparison) => {
        const error = onComparison(comparison);
        if (!error) setError(null);
        return error;
      }}
    >
      {values}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </FilterMatchMenu>
  );
}
