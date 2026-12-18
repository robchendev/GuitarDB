import type { ComponentProps } from 'react';
import { useId } from 'react';

import type { FieldValidationProps } from './field';
import styles from './field.module.css';

type Props = Omit<ComponentProps<'textarea'>, 'required'> &
  FieldValidationProps & {
    label: string;
    hint?: string | undefined;
  };

export function TextArea({ label, hint, error, ...props }: Props) {
  const id = useId();
  const description = [props['aria-describedby'], hint && `${id}-hint`]
    .filter(Boolean)
    .join(' ');
  return (
    <div className={styles.control}>
      <label htmlFor={id}>{label}</label>
      {hint && (
        <p id={`${id}-hint`} className={styles.hint}>
          {hint}
        </p>
      )}
      <textarea
        {...props}
        className={`${styles.input} ${styles.textarea}${props.className ? ` ${props.className}` : ''}`}
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : description || undefined}
      />
      {error && (
        <p className={styles.invalidFeedback} id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
