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
      <textarea
        {...props}
        className={`${styles.input} ${styles.textarea}${props.className ? ` ${props.className}` : ''}`}
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : props['aria-describedby']}
      />
      {error && (
        <p className={styles.invalidFeedback} id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
