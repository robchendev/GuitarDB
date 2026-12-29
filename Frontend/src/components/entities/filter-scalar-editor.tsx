import { useId } from 'react';
import fieldStyles from '@/components/ui/form/field.module.css';
import {
  filterComparisons,
  filterValueError,
  isValidFilterNumber,
} from '@/lib/entities/filter-tree';
import type {
  FilterComparison,
  FilterField,
  FilterMatchConfiguration,
  ScalarFilterCondition,
} from '@/types/entity-filters';

import { FilterMatchMenu, type FilterMatchView } from './filter-match-menu';
import type { FilterScalarDraft } from './filter-editor-state';
import styles from './filter-tree-search.module.css';

export function FilterScalarEditor({
  definition,
  condition,
  comparison,
  matching,
  draft,
  onChange,
  onFinish,
  onComparison,
  view,
  onViewChange,
}: {
  definition: FilterField;
  condition: ScalarFilterCondition | null;
  comparison: FilterComparison;
  matching: FilterMatchConfiguration;
  draft: FilterScalarDraft | undefined;
  onChange: (
    draft: FilterScalarDraft,
    condition: ScalarFilterCondition | null,
  ) => string | null;
  onFinish: () => void;
  onComparison: (comparison: FilterComparison) => string | null;
  view: FilterMatchView;
  onViewChange: (view: FilterMatchView) => void;
}) {
  const { label, valueType } = definition;
  const numeric = valueType === 'number' || valueType === 'integer';
  const date = valueType === 'date';
  const source = condition
    ? date
      ? String(condition.value).slice(0, 10)
      : String(condition.value)
    : '';
  const value = draft?.value ?? source;
  const error = draft?.error;
  const errorId = useId();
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
  function change(raw: string) {
    const number = Number(raw);
    const invalid =
      numeric &&
      raw !== '' &&
      (!/^-?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(raw) ||
        !isValidFilterNumber(number, definition));
    const error = invalid ? filterValueError(definition) : null;
    return onChange(
      { value: raw, error },
      invalid
        ? condition
        : raw === ''
          ? null
          : {
              field: definition.key,
              value: date ? `${raw}T00:00:00Z` : number,
              ...(comparison === 'eq' ? {} : { comparison }),
            },
    );
  }
  const values = (
    <>
      <input
        type={date ? 'date' : 'text'}
        inputMode={
          numeric
            ? valueType === 'integer'
              ? 'numeric'
              : 'decimal'
            : undefined
        }
        aria-label={label}
        className={`${fieldStyles.input} ${styles.valueInput}`}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        value={value}
        onChange={(event) => {
          change(event.currentTarget.value);
        }}
        onKeyDown={(event) => {
          if (!numeric || event.key !== 'Enter') return;
          event.preventDefault();
          event.stopPropagation();
          if (!change(event.currentTarget.value)) onFinish();
        }}
      />
    </>
  );
  return (
    <FilterMatchMenu
      view={view}
      onViewChange={onViewChange}
      label={`${label} comparison`}
      choices={choices}
      selected={comparison}
      onChange={onComparison}
    >
      {values}
      {error && (
        <p id={errorId} className={styles.error} role="alert">
          {error}
        </p>
      )}
    </FilterMatchMenu>
  );
}
