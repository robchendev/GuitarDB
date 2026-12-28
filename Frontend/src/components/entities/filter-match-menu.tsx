import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { MdChevronRight } from 'react-icons/md';

import actions from '@/components/ui/actions.module.css';
import type { FilterMatchOption } from '@/types/entity-filters';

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
  const menu = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (choosing)
      menu.current
        ?.querySelector<HTMLButtonElement>('[aria-checked="true"]')
        ?.focus();
  }, [choosing]);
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
      {choosing ? (
        <div
          ref={menu}
          className={styles.matchChoices}
          role="radiogroup"
          tabIndex={-1}
          aria-label={label}
          onKeyDown={(event) => {
            if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key))
              return;
            const buttons = [...event.currentTarget.querySelectorAll('button')];
            const index = buttons.findIndex(
              (button) => button === event.target,
            );
            if (index < 0) return;
            event.preventDefault();
            const offset = event.key === 'ArrowUp' ? -1 : 1;
            buttons[
              event.key === 'Home'
                ? 0
                : event.key === 'End'
                  ? buttons.length - 1
                  : (index + offset + buttons.length) % buttons.length
            ]?.focus();
          }}
        >
          {choices.map((choice) => (
            <button
              type="button"
              key={choice.value}
              role="radio"
              aria-label={`${choice.label}${choice.description ? `: ${choice.description}` : ''}`}
              aria-checked={choice.value === selected}
              onClick={() => {
                const error = onChange(choice.value);
                setError(error);
                if (!error) {
                  setChoosing(false);
                  trigger.current?.focus();
                }
              }}
            >
              <span className={styles.matchMarker}>
                {choice.value === selected && (
                  <MdChevronRight aria-hidden="true" />
                )}
              </span>
              <strong
                className={choice.negated ? styles.negatedMatch : undefined}
              >
                {choice.label}
              </strong>
              {choice.description && <span>: {choice.description}</span>}
            </button>
          ))}
        </div>
      ) : (
        children
      )}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </>
  );
}
