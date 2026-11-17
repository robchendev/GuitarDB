import { useId } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import type { FieldPathByValue } from 'react-hook-form';

import fieldStyles from '@/components/ui/form/field.module.css';

import type { Values } from '../types/editor';

export function GuitarCatalogField({
  name,
  label,
  options,
  selected,
  disabled,
  onClear,
}: {
  name: FieldPathByValue<Values, number | null>;
  label: string;
  options: { id: number; name: string }[];
  selected: { id: number; name: string } | null;
  disabled: boolean;
  onClear?: () => void;
}) {
  const { control } = useFormContext<Values>();
  const id = useId();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <div className={fieldStyles.control}>
          <label htmlFor={id}>{label}</label>
          <select
            className={fieldStyles.input}
            id={id}
            name={field.name}
            ref={field.ref}
            onBlur={field.onBlur}
            value={field.value ?? ''}
            disabled={disabled}
            onChange={(event) => {
              const value =
                event.target.value === '' ? null : Number(event.target.value);
              field.onChange(value);
              if (value === null) onClear?.();
            }}
            aria-invalid={Boolean(fieldState.error)}
            aria-describedby={fieldState.error ? `${id}-error` : undefined}
          >
            <option value="">Not specified</option>
            {selected &&
              selected.id === field.value &&
              !options.some((option) => option.id === selected.id) && (
                <option value={selected.id}>{selected.name}</option>
              )}
            {options.map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
          </select>
          {fieldState.error && (
            <p
              id={`${id}-error`}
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
