import { useLayoutEffect, useRef } from 'react';
import { MdChevronRight } from 'react-icons/md';

import styles from './filter-tree-search.module.css';

export function FilterMatchChoices<T extends string | boolean>({
  label,
  choices,
  selected,
  onChange,
}: {
  label: string;
  choices: readonly {
    value: T;
    label: string;
    description?: string;
    negated?: boolean;
  }[];
  selected: T;
  onChange: (value: T) => void;
}) {
  const menu = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    menu.current
      ?.querySelector<HTMLButtonElement>('[aria-checked="true"]')
      ?.focus();
  }, []);
  return (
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
        const index = buttons.findIndex((button) => button === event.target);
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
          key={String(choice.value)}
          role="radio"
          aria-label={`${choice.label}${choice.description ? ` (${choice.description})` : ''}`}
          aria-checked={selected === choice.value}
          onClick={() => onChange(choice.value)}
        >
          <span className={styles.matchMarker}>
            {selected === choice.value && <MdChevronRight aria-hidden="true" />}
          </span>
          <span>
            <span className={choice.negated ? styles.negatedMatch : undefined}>
              {choice.label}
            </span>
            {choice.description && ` (${choice.description})`}
          </span>
        </button>
      ))}
    </div>
  );
}
