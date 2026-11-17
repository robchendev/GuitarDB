import { useQuery } from '@tanstack/react-query';
import { useId } from 'react';
import { Controller, useFormContext } from 'react-hook-form';

import { QueryFeedback } from '@/components/entities/query-feedback';
import fieldStyles from '@/components/ui/form/field.module.css';
import { TextInput } from '@/components/ui/form/text-input';

import { getSpecificationOptionsQueryOptions } from '../api/get-specification-options';
import {
  guitarFieldLabels,
  guitarHandednessLabels,
} from '../constants/field-labels';
import type { Values } from '../types/editor';
import type { Guitar } from '../types/guitar';

import styles from './guitar-specifications.module.css';

const lookups = [
  { field: 'guitarTypeId', property: 'guitarType', options: 'guitarTypes' },
  {
    field: 'guitarBodyShapeId',
    property: 'guitarBodyShape',
    options: 'bodyShapes',
  },
  {
    field: 'guitarBracingTypeId',
    property: 'guitarBracingType',
    options: 'bracingTypes',
  },
] as const;
const integers = [
  { field: 'numberOfStrings', min: 1 },
  { field: 'numberOfFrets', min: 0 },
  { field: 'weightGrams', min: 1 },
] as const;

export function GuitarSpecifications({
  initial,
}: {
  initial: Pick<
    Guitar,
    'guitarType' | 'guitarBodyShape' | 'guitarBracingType'
  > | null;
}) {
  const {
    control,
    register,
    formState: { errors },
  } = useFormContext<Values>();
  const result = useQuery(getSpecificationOptionsQueryOptions());
  const id = useId();
  return (
    <fieldset className={styles.specifications}>
      <legend>Specifications</legend>
      <QueryFeedback
        query={result}
        loading="Loading specification options..."
      />
      <div className={styles.fields}>
        {lookups.map((lookup) => (
          <Controller
            key={lookup.field}
            control={control}
            name={lookup.field}
            render={({ field, fieldState }) => {
              const options = result.data?.[lookup.options] ?? [];
              const selected = initial?.[lookup.property];
              const fieldId = `${id}-${lookup.field}`;
              return (
                <div className={fieldStyles.control}>
                  <label htmlFor={fieldId}>
                    {guitarFieldLabels[lookup.property]}
                  </label>
                  <select
                    className={fieldStyles.input}
                    id={fieldId}
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={field.value ?? ''}
                    disabled={!result.data}
                    onChange={(event) =>
                      field.onChange(
                        event.target.value === ''
                          ? null
                          : Number(event.target.value),
                      )
                    }
                    aria-invalid={Boolean(fieldState.error)}
                    aria-describedby={
                      fieldState.error ? `${fieldId}-error` : undefined
                    }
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
                      id={`${fieldId}-error`}
                      className={fieldStyles.invalidFeedback}
                      role="alert"
                    >
                      {fieldState.error.message}
                    </p>
                  )}
                </div>
              );
            }}
          />
        ))}
        {integers.map(({ field, min }) => (
          <TextInput
            key={field}
            label={guitarFieldLabels[field]}
            type="number"
            min={min}
            max={2_147_483_647}
            step={1}
            {...register(field, {
              setValueAs: (value: string | null | undefined) =>
                value == null || value === '' ? null : Number(value),
            })}
            error={errors[field]?.message}
          />
        ))}
        <TextInput
          label={guitarFieldLabels.scaleLength}
          type="number"
          min="0.001"
          max="9999.999"
          step="0.001"
          {...register('scaleLength', {
            setValueAs: (value: string | null | undefined) =>
              value == null || value === '' ? null : Number(value),
          })}
          error={errors.scaleLength?.message}
        />
        <Controller
          control={control}
          name="isLeftHanded"
          render={({ field }) => (
            <div className={fieldStyles.control}>
              <label htmlFor={`${id}-handedness`}>
                {guitarFieldLabels.isLeftHanded}
              </label>
              <select
                className={fieldStyles.input}
                id={`${id}-handedness`}
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value === null ? '' : String(field.value)}
                onChange={(event) =>
                  field.onChange(
                    event.target.value === ''
                      ? null
                      : event.target.value === 'true',
                  )
                }
              >
                <option value="">Not specified</option>
                <option value="false">{guitarHandednessLabels.right}</option>
                <option value="true">{guitarHandednessLabels.left}</option>
              </select>
            </div>
          )}
        />
      </div>
    </fieldset>
  );
}
