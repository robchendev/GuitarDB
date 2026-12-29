import { useRef, useState } from 'react';
import { MdDeleteOutline } from 'react-icons/md';
import type { SelectInstance } from 'react-select';

import actions from '@/components/ui/actions.module.css';
import type {
  FilterField,
  FilterOption,
  FilterValue,
} from '@/types/entity-filters';

import { EntityLookup } from './entity-lookup';
import styles from './filter-tree-search.module.css';

function SelectedChoice({
  definition,
  value,
  onRemove,
}: {
  definition: FilterField;
  value: FilterValue;
  onRemove: () => void;
}) {
  const { Options, label, showIds = true } = definition;
  return (
    <Options open={false} query={null} value={value}>
      {({ name, selectedError, selectedResolved, retry }) => (
        <li className={styles.selectedChoice}>
          <button
            type="button"
            className={`${actions.secondary} ${styles.clear}`}
            aria-label={`Clear ${label.toLowerCase()} #${value} filter`}
            onClick={onRemove}
          >
            <MdDeleteOutline aria-hidden="true" />
          </button>
          <div>
            <span>
              {name ? `${name}${showIds ? ` (#${value})` : ''}` : `#${value}`}
            </span>
            {selectedError ? (
              <div role="alert">
                <p>{selectedError.message}</p>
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
            ) : selectedResolved && !name ? (
              <p
                className={styles.error}
                role="status"
              >{`${label}${showIds ? ` #${value}` : ''} was not found.`}</p>
            ) : null}
          </div>
        </li>
      )}
    </Options>
  );
}

export function FilterLookupChoices({
  definition,
  labelledBy,
  values,
  onChange,
}: {
  definition: FilterField;
  labelledBy: string;
  values: FilterValue[];
  onChange: (values: FilterValue[]) => string | null;
}) {
  const { Options, label, showIds = true } = definition;
  const [query, setQuery] = useState<string | null>(null);
  const search = useRef<SelectInstance<FilterOption> | null>(null);
  return (
    <>
      {values.length > 0 && (
        <ul className={styles.selectedChoices}>
          {values.map((value) => (
            <SelectedChoice
              key={String(value)}
              definition={definition}
              value={value}
              onRemove={() => {
                if (!onChange(values.filter((selected) => selected !== value)))
                  search.current?.focus();
              }}
            />
          ))}
        </ul>
      )}
      <Options open query={query} value={null}>
        {({ results, pending, error, retry }) => (
          <>
            <EntityLookup<FilterOption>
              label={label}
              labelledBy={labelledBy}
              plural={`${label.toLowerCase()} options`}
              selected={null}
              onSelect={(option) =>
                option ? onChange([...values, option.id]) === null : false
              }
              isOptionDisabled={(option) => values.includes(option.id)}
              query={query}
              onSearch={setQuery}
              results={results}
              groupBy={(option) => option.group}
              showIds={showIds}
              pending={pending}
              error={error}
              focusOnMount
              inlineMenu
              selectRef={(instance) => {
                search.current = instance;
              }}
            />
            {error && retry && (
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
    </>
  );
}
