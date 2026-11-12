import type { ComponentProps } from 'react';
import { useId } from 'react';

type Props = ComponentProps<'textarea'> & {
  label: string;
  error?: string | undefined;
};

export function TextArea({ label, error, ...props }: Props) {
  const id = useId();
  return (
    <div className="control">
      <label htmlFor={id}>{label}</label>
      <div className={`text-area-group${error ? ' is-invalid' : ''}`}>
        <textarea
          {...props}
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
        />
      </div>
      {error && (
        <p className="invalid-feedback" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
