import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import {
  Controller,
  useFieldArray,
  useFormContext,
  useWatch,
} from 'react-hook-form';

import { EntityLookup } from '@/components/entities/entity-lookup';
import { TextInput } from '@/components/ui/form/text-input';
import fieldStyles from '@/components/ui/form/field.module.css';
import { getPickupLookupQueryOptions } from '@/lib/entities/get-pickups';
import { pickupLabel } from '@/types/pickup';

import type { Values } from '../types/editor';
import { pickupPositionLabels } from '../types/specifications';

import styles from './guitar-specifications.module.css';

function PickupInstallationField({
  index,
  disabled,
}: {
  index: number;
  disabled: boolean;
}) {
  const {
    control,
    setValue,
    trigger,
    formState: { errors },
  } = useFormContext<Values>();
  const installation = useWatch({
    control,
    name: `pickups.${index}` as const,
  });
  const [lookup, setLookup] = useState<string | null>(null);
  const [mode, setMode] = useState<'product' | 'text'>(() =>
    installation.pickupText?.trim() ? 'text' : 'product',
  );
  const id = useId();
  const result = useQuery({
    ...getPickupLookupQueryOptions(lookup ?? ''),
    enabled: lookup !== null,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  function changeMode(next: 'product' | 'text') {
    setMode(next);
    setLookup(null);
    if (next === 'text') {
      setValue(`pickups.${index}.pickup`, null, { shouldDirty: true });
      setValue(`pickups.${index}.pickupId`, null, {
        shouldDirty: true,
      });
    } else {
      setValue(`pickups.${index}.pickupText`, null, {
        shouldDirty: true,
      });
    }
    void trigger(`pickups.${index}`);
  }
  return (
    <div className={styles.fields}>
      <div
        className={styles.pickupMode}
        role="group"
        aria-label={`Factory pickups ${index + 1}`}
      >
        <label>
          <input
            type="radio"
            name={`${id}-mode`}
            aria-label={`Pickup product ${index + 1}`}
            checked={mode === 'product'}
            disabled={disabled}
            onChange={() => changeMode('product')}
          />
          Pickup product
        </label>
        <label>
          <input
            type="radio"
            name={`${id}-mode`}
            aria-label={`Pickup text ${index + 1}`}
            checked={mode === 'text'}
            disabled={disabled}
            onChange={() => changeMode('text')}
          />
          Pickup text
        </label>
      </div>
      <div className={styles.pairRow}>
        {mode === 'product' ? (
          <EntityLookup
            label={`Pickup product ${index + 1}`}
            plural="pickups"
            disabled={disabled}
            selected={
              installation.pickup
                ? {
                    id: installation.pickup.id,
                    name: pickupLabel(installation.pickup),
                  }
                : null
            }
            query={lookup}
            pending={result.isFetching}
            error={result.error}
            fieldError={errors.pickups?.[index]?.pickupText?.message}
            results={result.data?.map((pickup) => ({
              id: pickup.id,
              name: pickupLabel(pickup),
            }))}
            onSearch={(search) => {
              if (search === lookup) void result.refetch();
              else setLookup(search);
            }}
            onSelect={(option) => {
              const pickup =
                result.data?.find(({ id }) => id === option?.id) ?? null;
              setValue(`pickups.${index}.pickup`, pickup, {
                shouldDirty: true,
              });
              setValue(`pickups.${index}.pickupId`, pickup?.id ?? null, {
                shouldDirty: true,
              });
              void trigger(`pickups.${index}`);
              setLookup(null);
            }}
          />
        ) : (
          <Controller
            control={control}
            name={`pickups.${index}.pickupText`}
            render={({ field, fieldState }) => (
              <TextInput
                label={`Pickup text ${index + 1}`}
                disabled={disabled}
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value ?? ''}
                onChange={(event) => field.onChange(event.target.value || null)}
                error={fieldState.error?.message}
              />
            )}
          />
        )}
        <Controller
          control={control}
          name={`pickups.${index}.position`}
          render={({ field, fieldState }) => (
            <div className={fieldStyles.control}>
              <label htmlFor={id}>Pickup position {index + 1}</label>
              <select
                id={id}
                className={fieldStyles.input}
                disabled={disabled}
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value ?? ''}
                aria-invalid={fieldState.invalid}
                aria-describedby={fieldState.error ? `${id}-error` : undefined}
                onChange={(event) =>
                  field.onChange(
                    event.target.value === ''
                      ? null
                      : Number(event.target.value),
                  )
                }
              >
                <option value="">Not specified</option>
                {Object.entries(pickupPositionLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              {fieldState.error && (
                <p id={`${id}-error`} role="alert">
                  {fieldState.error.message}
                </p>
              )}
            </div>
          )}
        />
      </div>
    </div>
  );
}

export function GuitarPickupsField({ disabled }: { disabled: boolean }) {
  const { control } = useFormContext<Values>();
  const { fields, append, remove, move } = useFieldArray({
    control,
    name: 'pickups',
  });
  return (
    <fieldset className={styles.specifications} disabled={disabled}>
      <legend>Factory pickups</legend>
      <ol className={styles.pickupList} aria-label="Selected factory pickups">
        {fields.map((field, index) => (
          <li key={field.id}>
            <PickupInstallationField index={index} disabled={disabled} />
            <button
              type="button"
              aria-label={`Move pickup ${index + 1} up`}
              disabled={index === 0}
              onClick={() => move(index, index - 1)}
            >
              Move up
            </button>{' '}
            <button
              type="button"
              aria-label={`Move pickup ${index + 1} down`}
              disabled={index === fields.length - 1}
              onClick={() => move(index, index + 1)}
            >
              Move down
            </button>{' '}
            <button
              type="button"
              aria-label={`Remove pickup ${index + 1}`}
              onClick={() => remove(index)}
            >
              Remove
            </button>
          </li>
        ))}
      </ol>
      <button
        type="button"
        onClick={() =>
          append({
            pickupId: null,
            pickup: null,
            pickupText: null,
            position: null,
          })
        }
      >
        Add pickup
      </button>
    </fieldset>
  );
}
