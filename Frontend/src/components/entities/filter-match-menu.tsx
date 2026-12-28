import { useRef, useState, type ReactNode } from 'react';

import actions from '@/components/ui/actions.module.css';
import type { FilterMatchOption } from '@/types/entity-filters';

import { FilterMatchChoices } from './filter-match-choices';
import styles from './filter-tree-search.module.css';

export function FilterMatchMenu<T extends string>({
  label,
  choices,
  selected,
  onChange,
  children,
}: {
  label: string;
  choices: readonly FilterMatchOption<T>[];
  selected: T;
  onChange: (value: T) => string | null;
  children: ReactNode;
}) {
  const [choosing, setChoosing] = useState(false);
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
          setChoosing(!choosing);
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
              setChoosing(false);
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
