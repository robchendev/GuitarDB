import type { ComponentProps } from 'react';
import { useId } from 'react';

import styles from './field.module.css';

type Props = ComponentProps<'textarea'> & {
  label: string;
  error?: string | undefined;
};

export function TextArea({ label, error, ...props }: Props) {
  const id = useId();
  return (
    <div className={styles.control}>
      <label htmlFor={id}>{label}</label>
      <div className={styles.group} data-invalid={error ? '' : undefined}>
        <textarea
          {...props}
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
        />
      </div>
      {error && (
        <p className={styles.invalidFeedback} id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
