import { useId, useState } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import type { FieldPathByValue } from 'react-hook-form';
import { MdArrowDropDown } from 'react-icons/md';

import { EntityLookup } from '@/components/entities/entity-lookup';
import fieldStyles from '@/components/ui/form/field.module.css';
import { lookupLabel, matchesLookup } from '@/utils/lookup';

import type { Values } from '../types/editor';

import styles from './guitar-specifications.module.css';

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
  const [active, setActive] = useState(false);
  const [query, setQuery] = useState('');
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const option =
          options.find((option) => option.id === field.value) ??
          (selected?.id === field.value ? selected : null);
        // Keep unopened catalog fields lightweight in large forms.
        if (!active)
          return (
            <div className={fieldStyles.control}>
              <label id={`${id}-label`} htmlFor={id}>
                {label}
              </label>
              <button
                id={id}
                type="button"
                role="combobox"
                aria-expanded="false"
                aria-haspopup="listbox"
                aria-controls={`${id}-options`}
                aria-labelledby={`${id}-label`}
                aria-invalid={Boolean(fieldState.error)}
                aria-describedby={fieldState.error ? `${id}-error` : undefined}
                className={`${fieldStyles.input} ${styles.catalogButton}`}
                disabled={disabled}
                ref={field.ref}
                onFocus={() => setActive(true)}
              >
                {lookupLabel(option) ?? 'Not specified'}
                <MdArrowDropDown aria-hidden="true" />
              </button>
              <div
                id={`${id}-options`}
                role="listbox"
                aria-label={label}
                hidden
              />
              {!disabled && (
                <input
                  type="hidden"
                  name={field.name}
                  value={field.value ?? ''}
                />
              )}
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
          );
        return (
          <EntityLookup
            focusOnMount
            label={label}
            plural="matches"
            name={field.name}
            selectRef={field.ref}
            onBlur={field.onBlur}
            selected={option}
            onSelect={(option) => {
              field.onChange(option?.id ?? null);
              setQuery('');
              if (option === null) onClear?.();
            }}
            query={query}
            onSearch={setQuery}
            results={options.filter((option) => matchesLookup(option, query))}
            pending={false}
            error={null}
            fieldError={fieldState.error?.message}
            disabled={disabled}
          />
        );
      }}
    />
  );
}
