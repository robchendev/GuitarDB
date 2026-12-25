import { useQuery } from '@tanstack/react-query';
import { useFormContext, useWatch } from 'react-hook-form';

import { QueryFeedback } from '@/components/entities/query-feedback';
import { TextInput } from '@/components/ui/form/text-input';
import { getSpecificationOptionsQueryOptions } from '@/lib/catalog/get-specification-options';

import {
  guitarFieldLabels,
  guitarHandednessLabels,
} from '../constants/field-labels';
import {
  guitarMaterialFields,
  isGuitarMaterialApplicable,
} from '../constants/material-fields';
import type { Values } from '../types/editor';
import type { Guitar } from '../types/guitar';
import {
  bodyConstructionLabels,
  FingerboardRadiusType,
  fingerboardRadiusTypeLabels,
  GuitarType,
  guitarTypeLabels,
  hasResonantBody,
  isElectricGuitar,
  neckJointLabels,
  MAXIMUM_SPECIFICATION_COUNT,
  MINIMUM_DIMENSION_MM,
  MAXIMUM_DIMENSION_MM,
  MINIMUM_TUNER_GEAR_RATIO,
  MAXIMUM_TUNER_GEAR_RATIO,
  type GuitarType as GuitarTypeValue,
} from '../types/specifications';

import { GuitarCatalogField } from './guitar-catalog-field';
import { GuitarSelectField } from './guitar-select-field';
import styles from './guitar-specifications.module.css';

const integers = [
  { field: 'numberOfStrings', min: 1 },
  { field: 'numberOfFrets', min: 0 },
  { field: 'weightGrams', min: 1 },
] as const;
const electricFields = [
  'hasVibrato',
  'bridgeStringLocking',
  'nutStringLocking',
] as const;
const booleanOptions = { false: 'No', true: 'Yes' };

export function GuitarSpecifications({
  initial,
  committedCorrection,
  onTypeSelected,
}: {
  initial: Guitar | null;
  committedCorrection: boolean;
  onTypeSelected: (selected: boolean) => void;
}) {
  const {
    register,
    setValue,
    control,
    formState: { errors },
  } = useFormContext<Values>();
  const type = useWatch({ control, name: 'guitarType' });
  const radius = useWatch({ control, name: 'fingerboardRadiusType' });
  const result = useQuery(getSpecificationOptionsQueryOptions());

  function changeType(type: GuitarTypeValue | null) {
    onTypeSelected(type !== null);
    for (const { key } of guitarMaterialFields)
      if (!isGuitarMaterialApplicable(key, type ?? undefined))
        setValue(`${key}Id`, null, {
          shouldDirty: true,
          shouldValidate: true,
        });
    if (!hasResonantBody(type ?? undefined))
      setValue('guitarBracingTypeId', null, {
        shouldDirty: true,
        shouldValidate: true,
      });
    if (type !== GuitarType.HollowOrSemiHollowElectric)
      setValue('bodyConstruction', null, {
        shouldDirty: true,
        shouldValidate: true,
      });
    if (!isElectricGuitar(type ?? undefined))
      for (const field of electricFields)
        setValue(field, null, { shouldDirty: true, shouldValidate: true });
  }

  const numeric = (
    name:
      | 'scaleLength'
      | 'nutWidthMm'
      | 'fingerboardRadiusMm'
      | 'fingerboardEndRadiusMm'
      | 'tunerGearRatio',
  ) => {
    const ratio = name === 'tunerGearRatio';
    return (
      <TextInput
        key={name}
        label={guitarFieldLabels[name]}
        type="number"
        disabled={committedCorrection}
        min={ratio ? MINIMUM_TUNER_GEAR_RATIO : MINIMUM_DIMENSION_MM}
        max={ratio ? MAXIMUM_TUNER_GEAR_RATIO : MAXIMUM_DIMENSION_MM}
        step={ratio ? MINIMUM_TUNER_GEAR_RATIO : MINIMUM_DIMENSION_MM}
        required={
          name === 'fingerboardRadiusMm' || name === 'fingerboardEndRadiusMm'
        }
        {...register(name, {
          setValueAs: (value: string | null | undefined) =>
            value == null || value === '' ? null : Number(value),
        })}
        error={errors[name]?.message}
      />
    );
  };
  return (
    <fieldset className={styles.specifications}>
      <legend>Specifications</legend>
      <QueryFeedback
        query={result}
        loading="Loading specification options..."
      />
      <div className={styles.fields}>
        <GuitarSelectField
          name="guitarType"
          label={guitarFieldLabels.guitarType}
          options={guitarTypeLabels}
          required
          disabled={committedCorrection}
          onChange={(value) =>
            changeType(
              typeof value === 'number' ? (value as GuitarTypeValue) : null,
            )
          }
        />
        {type === GuitarType.HollowOrSemiHollowElectric && (
          <GuitarSelectField
            name="bodyConstruction"
            label={guitarFieldLabels.bodyConstruction}
            options={bodyConstructionLabels}
            required
            disabled={committedCorrection}
          />
        )}
        <GuitarCatalogField
          name="guitarBodyShapeId"
          label={guitarFieldLabels.guitarBodyShape}
          options={result.data?.bodyShapes ?? []}
          selected={initial?.guitarBodyShape ?? null}
          disabled={!result.data || committedCorrection}
        />
        {hasResonantBody(type) && (
          <GuitarCatalogField
            name="guitarBracingTypeId"
            label={guitarFieldLabels.guitarBracingType}
            options={result.data?.bracingTypes ?? []}
            selected={initial?.guitarBracingType ?? null}
            disabled={!result.data || committedCorrection}
          />
        )}
        {integers.map(({ field, min }) => (
          <TextInput
            key={field}
            label={guitarFieldLabels[field]}
            type="number"
            disabled={committedCorrection}
            min={min}
            max={MAXIMUM_SPECIFICATION_COUNT}
            step={1}
            {...register(field, {
              setValueAs: (value: string | null | undefined) =>
                value == null || value === '' ? null : Number(value),
            })}
            error={errors[field]?.message}
          />
        ))}
        {numeric('scaleLength')}
        {numeric('nutWidthMm')}
        <GuitarSelectField
          name="neckJoint"
          label={guitarFieldLabels.neckJoint}
          options={neckJointLabels}
          disabled={committedCorrection}
        />
        <GuitarSelectField
          name="fingerboardRadiusType"
          label={guitarFieldLabels.fingerboardRadiusType}
          options={fingerboardRadiusTypeLabels}
          disabled={committedCorrection}
          onChange={(value) => {
            if (value !== FingerboardRadiusType.Compound)
              setValue('fingerboardEndRadiusMm', null, {
                shouldDirty: true,
                shouldValidate: true,
              });
            if (
              value !== FingerboardRadiusType.Constant &&
              value !== FingerboardRadiusType.Compound
            )
              setValue('fingerboardRadiusMm', null, {
                shouldDirty: true,
                shouldValidate: true,
              });
          }}
        />
        {(radius === FingerboardRadiusType.Constant ||
          radius === FingerboardRadiusType.Compound) &&
          numeric('fingerboardRadiusMm')}
        {radius === FingerboardRadiusType.Compound &&
          numeric('fingerboardEndRadiusMm')}
        <GuitarSelectField
          name="isLeftHanded"
          label={guitarFieldLabels.isLeftHanded}
          options={{
            false: guitarHandednessLabels.right,
            true: guitarHandednessLabels.left,
          }}
          disabled={committedCorrection}
        />
        <GuitarSelectField
          name="lockingTuners"
          label={guitarFieldLabels.lockingTuners}
          options={booleanOptions}
          disabled={committedCorrection}
        />
        {numeric('tunerGearRatio')}
        <GuitarSelectField
          name="supportsCoilSplitting"
          label={guitarFieldLabels.supportsCoilSplitting}
          options={booleanOptions}
          disabled={committedCorrection}
        />
        <GuitarSelectField
          name="supportsCoilTapping"
          label={guitarFieldLabels.supportsCoilTapping}
          options={booleanOptions}
          disabled={committedCorrection}
        />
        <GuitarSelectField
          name="hasOnboardPreamp"
          label={guitarFieldLabels.hasOnboardPreamp}
          options={booleanOptions}
          disabled={committedCorrection}
        />
        {isElectricGuitar(type) &&
          electricFields.map((field) => (
            <GuitarSelectField
              key={field}
              name={field}
              label={guitarFieldLabels[field]}
              options={booleanOptions}
              disabled={committedCorrection}
            />
          ))}
      </div>
    </fieldset>
  );
}
