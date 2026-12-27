import { useState } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import type { FieldPathByValue } from 'react-hook-form';

import { EntityLookup } from '@/components/entities/entity-lookup';
import { matchesLookup } from '@/utils/lookup';

import type { Values } from '../types/editor';

export function GuitarCatalogField({
  name,
  label,
  options,
  selected,
  disabled,
  requiresMaterial = false,
  onClear,
}: {
  name: FieldPathByValue<Values, number | null>;
  label: string;
  options: { id: number; name: string }[];
  selected: { id: number; name: string } | null;
  disabled: boolean;
  requiresMaterial?: boolean;
  onClear?: () => void;
}) {
  const { control } = useFormContext<Values>();
  const [query, setQuery] = useState('');
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const option =
          options.find((option) => option.id === field.value) ??
          (selected?.id === field.value ? selected : null);
        return (
          <EntityLookup
            collapsedPlaceholder={
              requiresMaterial ? 'Select a material first' : 'Not specified'
            }
            label={label}
            showIds={
              name !== 'guitarBodyShapeId' && name !== 'guitarBracingTypeId'
            }
            staticLabel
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
            disabled={disabled || requiresMaterial}
          />
        );
      }}
    />
  );
}
