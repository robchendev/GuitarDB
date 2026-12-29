import { useState } from 'react';

import actions from '@/components/ui/actions.module.css';
import fieldStyles from '@/components/ui/form/field.module.css';
import type { FixedChoiceSelection } from '@/lib/entities/fixed-choice-filter';
import type {
  FilterField,
  FilterMatchConfiguration,
} from '@/types/entity-filters';
import { matchesLookup } from '@/utils/lookup';

import { FilterLookupChoices } from './filter-lookup-choices';
import { FilterMatchChoices } from './filter-match-choices';
import { FilterMatchMenu, type FilterMatchView } from './filter-match-menu';
import styles from './filter-tree-search.module.css';

export function FilterChoiceEditor({
  definition,
  selection,
  matching,
  labelledBy,
  view,
  onViewChange,
  onChange,
}: {
  definition: FilterField;
  selection: FixedChoiceSelection;
  matching: FilterMatchConfiguration;
  labelledBy: string;
  view: FilterMatchView;
  onViewChange: (view: FilterMatchView) => void;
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
  const mode = selection.excluded
    ? 'ne'
    : selection.operator === 'and'
      ? 'and'
      : 'eq';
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
  if (valueType === 'boolean') {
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
    <FilterMatchMenu
      view={view}
      onViewChange={onViewChange}
      label={`${label} mode`}
      choices={choices}
      selected={mode}
      onChange={(mode) =>
        change({
          ...selection,
          excluded: mode === 'ne',
          ...(valueType === 'enumSet'
            ? { operator: mode === 'and' ? 'and' : 'or' }
            : {}),
        })
      }
    >
      {definition.fixedChoices ? (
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
              <>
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
              </>
            );
          }}
        </Options>
      ) : (
        <FilterLookupChoices
          definition={definition}
          labelledBy={labelledBy}
          values={selection.values}
          onChange={(values) => change({ ...selection, values })}
        />
      )}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </FilterMatchMenu>
  );
}
