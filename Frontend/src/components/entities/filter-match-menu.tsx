import { useRef, useState, type ReactNode } from 'react';

import actions from '@/components/ui/actions.module.css';
import type { FilterMatchOption } from '@/types/entity-filters';

import { FilterMatchChoices } from './filter-match-choices';
import styles from './filter-tree-search.module.css';

export type FilterMatchView = 'values' | 'matching';

export function FilterMatchMenu<T extends string>({
  label,
  choices,
  selected,
  onChange,
  children,
  view,
  onViewChange,
}: {
  label: string;
  choices: readonly FilterMatchOption<T>[];
  selected: T;
  onChange: (value: T) => string | null;
  children: ReactNode;
  view: FilterMatchView;
  onViewChange: (view: FilterMatchView) => void;
}) {
  const choosing = view === 'matching';
  const [error, setError] = useState<string | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const current = choices.find((choice) => choice.value === selected);
  if (!current) throw new Error('Unsupported filter comparison.');
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={`${actions.secondary} ${styles.matchToggle}`}
        aria-label={label}
        aria-expanded={choosing}
        onClick={() => {
          setError(null);
          onViewChange(choosing ? 'values' : 'matching');
        }}
      >
        <span className={current.negated ? styles.negatedMatch : undefined}>
          {current.label}
        </span>
      </button>
      {choosing && (
        <FilterMatchChoices
          label={label}
          choices={choices}
          selected={selected}
          onChange={(value) => {
            const error = onChange(value);
            setError(error);
            if (!error) {
              onViewChange('values');
              trigger.current?.focus();
            }
          }}
        />
      )}
      <div hidden={choosing}>{children}</div>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </>
  );
}
