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
  return (
    <div className={styles.control}>
      {label && <label htmlFor={id}>{label}</label>}
      <div
        className={styles.group}
        data-invalid={error ? '' : undefined}
        onPointerDown={(event) => {
          if (event.target !== event.currentTarget) return;
          const input = event.currentTarget.querySelector('input');
          if (!input || input.disabled) return;
          event.preventDefault();
          input.focus();
        }}
      >
        <input
          {...props}
          placeholder={props.placeholder ?? label}
          id={id}
          type={type === 'password' && visible ? 'text' : type}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        {type === 'password' && (
          <button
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
        )}
      </div>
      {error && (
        <p id={`${id}-error`} className={styles.invalidFeedback} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
