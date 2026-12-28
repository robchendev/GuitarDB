import { useState } from 'react';

import actions from '@/components/ui/actions.module.css';
import fieldStyles from '@/components/ui/form/field.module.css';
import type { FixedChoiceSelection } from '@/lib/entities/fixed-choice-filter';
import type {
  FilterField,
  FilterMatchConfiguration,
} from '@/types/entity-filters';
import { matchesLookup } from '@/utils/lookup';

import { FilterMatchMenu } from './filter-match-menu';
import { FilterMatchChoices } from './filter-match-choices';
import styles from './filter-tree-search.module.css';

export function FixedChoiceFilter({
  definition,
  selection,
  matching,
  onChange,
}: {
  definition: FilterField;
  selection: FixedChoiceSelection;
  matching: FilterMatchConfiguration;
  onChange: (selection: FixedChoiceSelection) => string | null;
}) {
  const {
    label,
    Options,
    searchableChoices,
    valueType,
    matchLabels,
    equalityOnly,
    showIds = true,
  } = definition;
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [draftMode, setDraftMode] = useState<'eq' | 'and' | 'ne'>(
    selection.excluded ? 'ne' : selection.operator === 'and' ? 'and' : 'eq',
  );
  const mode =
    selection.values.length > 1
      ? selection.excluded
        ? 'ne'
        : selection.operator === 'and'
          ? 'and'
          : 'eq'
      : draftMode;
  const boolean = valueType === 'boolean';
  const choices = matching.choices.filter(
    (choice) =>
      (!equalityOnly || choice.value === 'eq') &&
      (valueType === 'enumSet' || choice.value !== 'and'),
  );
  function change(next: FixedChoiceSelection) {
    const error = onChange(next);
    setError(error);
    return error;
  }
  if (boolean) {
    if (!matchLabels)
      throw new Error('Boolean filter match labels are required.');
    return (
      <>
        <FilterMatchChoices
          label={`${label} condition`}
          choices={[
            {
              value: true,
              label: matchLabels.positive,
              ...(matchLabels.positiveDescription
                ? { description: matchLabels.positiveDescription }
                : {}),
            },
            {
              value: false,
              label: matchLabels.negative,
              ...(matchLabels.negativeDescription
                ? { description: matchLabels.negativeDescription }
                : {}),
            },
          ]}
          selected={selection.values[0] === true}
          onChange={(value) => change({ values: [value], excluded: false })}
        />
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
      </>
    );
  }
  return (
    <Options open query="" value={selection.values[0] ?? null}>
      {({
        results,
        pending,
        error: requestError,
        selectedError,
        selectedResolved,
        retry,
      }) => {
        const missing = selectedResolved
          ? selection.values.filter(
              (value) => !results?.some((result) => result.id === value),
            )
          : [];
        return (
          <FilterMatchMenu
            label={`${label} mode`}
            choices={choices}
            selected={mode}
            onChange={(mode) => {
              const error = onChange({
                ...selection,
                excluded: mode === 'ne',
                ...(valueType === 'enumSet'
                  ? { operator: mode === 'and' ? 'and' : 'or' }
                  : {}),
              });
              if (!error) {
                setDraftMode(mode);
                setError(null);
              }
              return error;
            }}
          >
            {searchableChoices && (
              <label>
                Search
                <input
                  type="search"
                  className={fieldStyles.input}
                  aria-label={`${label} search`}
                  value={query}
                  onChange={(event) => setQuery(event.currentTarget.value)}
                />
              </label>
            )}
            {pending && <p role="status">Loading options...</p>}
            {requestError ? (
              <div role="alert">
                <p>{requestError.message}</p>
                {retry && (
                  <button
                    type="button"
                    className={actions.secondary}
                    onClick={retry}
                  >
                    Try again
                  </button>
                )}
              </div>
            ) : (
              <>
                {(selectedError || missing.length > 0) && (
                  <p className={styles.error} role="status">
                    {selectedError?.message ??
                      `${label}${showIds ? ` #${missing.join(', #')}` : ''} was not found.`}
                  </p>
                )}
                <div className={styles.choiceList}>
                  {results
                    ?.filter((option) => matchesLookup(option, query))
                    .map((option) => (
                      <label key={option.id}>
                        <input
                          type="checkbox"
                          checked={selection.values.includes(option.id)}
                          onChange={(event) =>
                            change({
                              ...selection,
                              excluded: mode === 'ne',
                              ...(valueType === 'enumSet'
                                ? { operator: mode === 'and' ? 'and' : 'or' }
                                : {}),
                              values: event.currentTarget.checked
                                ? [...selection.values, option.id]
                                : selection.values.filter(
                                    (value) => value !== option.id,
                                  ),
                            })
                          }
                        />
                        <span>{option.name}</span>
                      </label>
                    ))}
                </div>
              </>
            )}
            {error && (
              <p className={styles.error} role="alert">
                {error}
              </p>
            )}
          </FilterMatchMenu>
        );
      }}
    </Options>
  );
}
