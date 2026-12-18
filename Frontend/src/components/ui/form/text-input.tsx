import type { ComponentProps, ReactNode } from 'react';
import { useId, useState } from 'react';
import { FaRegEye, FaRegEyeSlash } from 'react-icons/fa';

import type { FieldValidationProps } from './field';
import styles from './field.module.css';

type Props = Omit<ComponentProps<'input'>, 'required'> &
  FieldValidationProps & {
    label: string;
    labelAction?: ReactNode;
    hint?: string | undefined;
    passwordRevealShortcut?: boolean;
  };

export function TextInput({
  label,
  error,
  labelAction,
  hint,
  type = 'text',
  passwordRevealShortcut = false,
  ...props
}: Props) {
  const generatedId = useId();
  const id = props.id ?? generatedId;
  const [visible, setVisible] = useState(false);
  const shortcutEnabled = type === 'password' && passwordRevealShortcut;
  const shortcutHintId = `${id}-reveal-hint`;
  const description = [
    props['aria-describedby'],
    !error && hint && `${id}-hint`,
    error && `${id}-error`,
    shortcutEnabled && shortcutHintId,
  ]
    .filter(Boolean)
    .join(' ');
  const input = (
    <input
      {...props}
      className={`${styles.input}${props.className ? ` ${props.className}` : ''}`}
      placeholder={props.placeholder ?? label}
      id={id}
      type={type === 'password' && visible ? 'text' : type}
      aria-invalid={Boolean(error)}
      aria-describedby={description || undefined}
      onKeyDown={
        shortcutEnabled
          ? (event) => {
              props.onKeyDown?.(event);
              if (
                event.defaultPrevented ||
                event.nativeEvent.isComposing ||
                !event.altKey ||
                event.ctrlKey ||
                event.metaKey ||
                event.shiftKey ||
                event.key !== 'Enter'
              )
                return;
              event.preventDefault();
              if (!event.repeat) setVisible((shown) => !shown);
            }
          : props.onKeyDown
      }
    />
  );
  return (
    <div className={styles.control}>
      {label &&
        (labelAction ? (
          <div className={styles.labelRow}>
            <label htmlFor={id}>{label}</label>
            {labelAction}
          </div>
        ) : (
          <label htmlFor={id}>{label}</label>
        ))}
      {hint && (
        <p id={`${id}-hint`} className={styles.hint}>
          {hint}
        </p>
      )}
      {type === 'password' ? (
        <div className={styles.textInput}>
          {input}
          <button
            className={styles.reveal}
            type="button"
            aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
            aria-pressed={visible}
            aria-keyshortcuts={shortcutEnabled ? 'Alt+Enter' : undefined}
            tabIndex={shortcutEnabled ? -1 : undefined}
            onClick={() => setVisible((shown) => !shown)}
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
      {shortcutEnabled && (
        <span id={shortcutHintId} hidden>
          Press Alt+Enter to show or hide this password.
        </span>
      )}
      {error && (
        <p id={`${id}-error`} className={styles.invalidFeedback} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
