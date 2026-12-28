import { useRef, useState } from 'react';

import { EntityLookup } from '@/components/entities/entity-lookup';
import actions from '@/components/ui/actions.module.css';
import fieldStyles from '@/components/ui/form/field.module.css';
import { filterComparisons } from '@/lib/entities/filter-tree';
import type {
  FilterComparison,
  FilterField,
  FilterMatchConfiguration,
  FilterOption,
  FilterValue,
  ScalarFilterCondition,
} from '@/types/entity-filters';

import { FilterMatchMenu } from './filter-match-menu';
import styles from './filter-tree-search.module.css';

export function FilterLookup({
  definition,
  condition,
  comparison,
  matching,
  labelledBy,
  onChange,
  onApply,
  onComparison,
}: {
  definition: FilterField;
  condition: ScalarFilterCondition | null;
  comparison: FilterComparison;
  matching: FilterMatchConfiguration;
  labelledBy: string;
  onChange: (condition: ScalarFilterCondition | null) => string | null;
  onApply: () => void;
  onComparison: (comparison: FilterComparison) => string | null;
}) {
  const { label, Options, valueType, showIds = true } = definition;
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
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const allowed = filterComparisons(definition).map(
    ([comparison]) => comparison,
  );
  const choices = matching.comparisons
    .filter((choice) => allowed.includes(choice.value))
    .map((choice) => ({
      ...choice,
      description:
        definition.comparisonDescriptions?.[choice.value] ??
        (choice.value === 'eq'
          ? (definition.matchLabels?.positive ?? choice.description)
          : choice.value === 'ne'
            ? (definition.matchLabels?.negative ?? choice.description)
            : choice.description),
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
  const values =
    numeric || date ? (
      <>
        <input
          ref={input}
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
    ) : (
      <Options open query={query} value={condition?.value ?? null}>
        {({ results, pending, error: requestError, retry, refresh }) => (
          <>
            <EntityLookup<FilterOption>
              label={label}
              labelledBy={labelledBy}
              plural={`${label.toLowerCase()} options`}
              selected={null}
              onSelect={(option) => {
                if (option && !change(option.id)) onApply();
              }}
              query={query}
              onSearch={setQuery}
              results={results}
              groupBy={(option) => option.group}
              showIds={showIds}
              pending={pending}
              error={requestError}
              focusOnMount
              inlineMenu
            />
            {refresh && (
              <button
                type="button"
                className={actions.secondary}
                disabled={pending}
                onClick={refresh}
              >
                {requestError ? 'Try again' : 'Refresh options'}
              </button>
            )}
            {!refresh && requestError && retry && (
              <button
                type="button"
                className={actions.secondary}
                onClick={retry}
              >
                Try again
              </button>
            )}
          </>
        )}
      </Options>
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
