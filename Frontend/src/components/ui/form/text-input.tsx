import type { ComponentProps } from 'react';
import { useId, useState } from 'react';
import { FaRegEye, FaRegEyeSlash } from 'react-icons/fa';

import styles from './field.module.css';

type Props = ComponentProps<'input'> & {
  label: string;
  error?: string | undefined;
};

export function TextInput({ label, error, type = 'text', ...props }: Props) {
  const generatedId = useId();
  const id = props.id ?? generatedId;
  const [visible, setVisible] = useState(false);
  const input = (
    <input
      {...props}
      className={`${styles.input}${props.className ? ` ${props.className}` : ''}`}
      placeholder={props.placeholder ?? label}
      id={id}
      type={type === 'password' && visible ? 'text' : type}
      aria-invalid={Boolean(error)}
      aria-describedby={error ? `${id}-error` : undefined}
    />
  );
  return (
    <div className={styles.control}>
      {label && <label htmlFor={id}>{label}</label>}
      {type === 'password' ? (
        <div className={styles.textInput}>
          {input}
          <button
            className={styles.reveal}
            type="button"
            aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
            aria-pressed={visible}
            onClick={() => setVisible(!visible)}
          >
            {visible ? (
              <FaRegEye aria-hidden="true" />
            ) : (
              <FaRegEyeSlash aria-hidden="true" />
            )}
          </button>
        </div>
      ) : (
        input
      )}
      {error && (
        <p id={`${id}-error`} className={styles.invalidFeedback} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
