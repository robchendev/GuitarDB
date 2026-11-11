import { useId, useState } from 'react';
import type { ComponentProps } from 'react';
import { FaRegEye, FaRegEyeSlash } from 'react-icons/fa';

type Props = ComponentProps<'input'> & {
  label: string;
  error?: string | undefined;
};
export function TextInput({ label, error, type = 'text', ...props }: Props) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <div className="control">
      <label htmlFor={id}>{label}</label>
      <div className={`input-group${error ? ' is-invalid' : ''}`}>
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
              <FaRegEyeSlash aria-hidden="true" />
            ) : (
              <FaRegEye aria-hidden="true" />
            )}
          </button>
        )}
      </div>
      {error && (
        <p id={`${id}-error`} className="invalid-feedback" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
