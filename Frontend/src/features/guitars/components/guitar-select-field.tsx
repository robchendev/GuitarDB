import { useId } from 'react';
import { Controller } from 'react-hook-form';
import type { FieldPathByValue } from 'react-hook-form';

import fieldStyles from '@/components/ui/form/field.module.css';

import type { Values } from '../types/editor';

export function GuitarSelectField({
  name,
  label,
  options,
  required = false,
  disabled = false,
  onChange,
}: {
  name: FieldPathByValue<Values, number | boolean | null>;
  label: string;
  options: Record<string, string>;
  required?: boolean;
  disabled?: boolean;
  onChange?: (value: number | boolean | null) => void;
}) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <Controller<Values, typeof name>
      name={name}
      render={({ field, fieldState }) => (
        <div className={fieldStyles.control}>
          <label htmlFor={id}>{label}</label>
          <select
            id={id}
            className={fieldStyles.input}
            name={field.name}
            ref={field.ref}
            onBlur={field.onBlur}
            value={field.value == null ? '' : String(field.value)}
            required={required}
            disabled={disabled}
            aria-invalid={fieldState.invalid}
            aria-describedby={fieldState.error ? errorId : undefined}
            onChange={(event) => {
              const selected = event.target.value;
              const value =
                selected === ''
                  ? null
                  : selected === 'true'
                    ? true
                    : selected === 'false'
                      ? false
                      : Number(selected);
              field.onChange(value);
              onChange?.(value);
            }}
          >
            <option value="">{required ? 'Select...' : 'Not specified'}</option>
            {Object.entries(options).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          {fieldState.error && (
            <p
              id={errorId}
              className={fieldStyles.invalidFeedback}
              role="alert"
            >
              {fieldState.error.message}
            </p>
          )}
        </div>
      )}
    />
  );
}
