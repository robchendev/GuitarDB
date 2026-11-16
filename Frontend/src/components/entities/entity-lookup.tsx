import type { ReactNode, Ref } from 'react';

import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';

import styles from './entity-form.module.css';

export type LookupOption = { id: number; name: string };

export function EntityLookup<T extends LookupOption>({
  label,
  plural,
  input,
  buttonRef,
  selected,
  onSearch,
  visible,
  pending,
  error,
  results,
  onAssign,
  onClear,
}: {
  label: string;
  plural: string;
  input: ReactNode;
  buttonRef: Ref<HTMLButtonElement>;
  selected: T | null;
  onSearch: () => void;
  visible: boolean;
  pending: boolean;
  error: Error | null;
  results: readonly T[] | undefined;
  onAssign: (option: T) => void;
  onClear?: () => void;
}) {
  return (
    <div className={styles.lookup}>
      {input}
      <div className={styles.selected}>
        Selected {label.toLowerCase()}: {selected?.name ?? 'None'}
      </div>
      <button
        className={actions.secondary}
        ref={buttonRef}
        type="button"
        onClick={onSearch}
      >
        Search {label}
      </button>
      {selected && onClear && (
        <button className={actions.secondary} type="button" onClick={onClear}>
          Clear {label}
        </button>
      )}
      {visible && (
        <div className={styles.results}>
          {pending && <p role="status">Searching {plural}...</p>}
          {error && <ErrorPanel error={error} />}
          {results && !results.length && <p>No {plural} found.</p>}
          {results?.map((option) => (
            <div key={option.id} className={styles.result}>
              <span>{option.name}</span>
              <button
                className={actions.secondary}
                type="button"
                aria-label={`Assign ${option.name}`}
                onClick={() => onAssign(option)}
              >
                Assign
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
