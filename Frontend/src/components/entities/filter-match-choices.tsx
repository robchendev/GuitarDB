import { useId } from 'react';

import styles from './filter-tree-search.module.css';

export function FilterMatchChoices<T extends string | boolean>({
  label,
  choices,
  selected,
  onChange,
}: {
  label: string;
  choices: readonly { value: T; label: string }[];
  selected: T;
  onChange: (value: T) => void;
}) {
  const name = useId();
  return (
    <div className={styles.choiceList} role="radiogroup" aria-label={label}>
      {choices.map(({ value, label }) => (
        <label key={String(value)}>
          <input
            type="radio"
            name={name}
            checked={selected === value}
            onChange={() => onChange(value)}
          />
          <span>{label}</span>
        </label>
      ))}
    </div>
  );
}
