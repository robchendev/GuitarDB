import { useId } from 'react';
import type { ComponentProps } from 'react';

type Props = ComponentProps<'textarea'> & {
  label: string;
  error?: string | undefined;
};
export function TextArea({ label, error, ...props }: Props) {
  const id = useId();
  return (
    <div className="control">
      <label htmlFor={id}>{label}</label>
      <textarea
        {...props}
        id={id}
        className={error ? 'is-invalid' : undefined}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {error && (
        <p className="invalid-feedback" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
