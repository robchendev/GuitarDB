import { useQuery } from '@tanstack/react-query';
import { Controller, useFormContext, useWatch } from 'react-hook-form';

import { QueryFeedback } from '@/components/entities/query-feedback';
import { RelationshipPicker } from '@/components/entities/relationship-picker';
import { TextInput } from '@/components/ui/form/text-input';
import { getSpecificationOptionsQueryOptions } from '@/lib/catalog/get-specification-options';
import { getStringSetLookupQueryOptions } from '@/lib/entities/get-string-sets';
import { getTunerMachineHeadLookupQueryOptions } from '@/lib/entities/get-tuner-machine-heads';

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
import { GuitarPickupsField } from './guitar-pickups-field';
import styles from './guitar-specifications.module.css';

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
        {...register(name, {
          setValueAs: (value: string | null | undefined) =>
            value == null || value === '' ? null : Number(value),
        })}
        error={errors[name]?.message}
      />
    );
  };
  const count = (name: 'numberOfStrings' | 'numberOfFrets' | 'weightGrams') => (
    <TextInput
      label={guitarFieldLabels[name]}
      type="number"
      disabled={committedCorrection}
      min={name === 'numberOfFrets' ? 0 : 1}
      max={MAXIMUM_SPECIFICATION_COUNT}
      step={1}
      {...register(name, {
        setValueAs: (value: string | null | undefined) =>
          value == null || value === '' ? null : Number(value),
      })}
      error={errors[name]?.message}
    />
  );
  return (
    <div className={styles.sections}>
      <QueryFeedback
        query={result}
        loading="Loading specification options..."
      />
      <fieldset className={styles.specifications}>
        <legend>Body</legend>
        <div className={styles.fields}>
          <div className={styles.tripleRow}>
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
            <GuitarCatalogField
              name="guitarBodyShapeId"
              label={guitarFieldLabels.guitarBodyShape}
              options={result.data?.bodyShapes ?? []}
              selected={initial?.guitarBodyShape ?? null}
              disabled={!result.data || committedCorrection}
            />
            <GuitarSelectField
              name="isLeftHanded"
              label={guitarFieldLabels.isLeftHanded}
              options={{
                false: guitarHandednessLabels.right,
                true: guitarHandednessLabels.left,
              }}
              disabled={committedCorrection}
            />
          </div>
          {hasResonantBody(type) && (
            <div className={styles.pairRow}>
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
                name="guitarBracingTypeId"
                label={guitarFieldLabels.guitarBracingType}
                options={result.data?.bracingTypes ?? []}
                selected={initial?.guitarBracingType ?? null}
                disabled={!result.data || committedCorrection}
              />
            </div>
          )}
        </div>
      </fieldset>
      <fieldset className={styles.specifications}>
        <legend>Dimensions</legend>
        <div className={styles.fields}>
          <div className={styles.pairRow}>
            {count('numberOfStrings')}
            {count('numberOfFrets')}
          </div>
          <div className={styles.tripleRow}>
            {count('weightGrams')}
            {numeric('scaleLength')}
            {numeric('nutWidthMm')}
          </div>
        </div>
      </fieldset>
      <fieldset className={styles.specifications}>
        <legend>Neck and fingerboard</legend>
        <div className={styles.fields}>
          <div className={styles.pairRow}>
            <GuitarSelectField
              name="neckJoint"
              label={guitarFieldLabels.neckJoint}
              options={neckJointLabels}
              disabled={committedCorrection}
            />
          </div>
          <div
            className={
              radius === FingerboardRadiusType.Compound
                ? styles.tripleRow
                : styles.pairRow
            }
          >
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
          </div>
        </div>
      </fieldset>
      <fieldset className={styles.specifications}>
        <legend>Hardware</legend>
        <div className={styles.fields}>
          <div className={styles.pairRow}>
            <GuitarSelectField
              name="lockingTuners"
              label={guitarFieldLabels.lockingTuners}
              options={booleanOptions}
              disabled={committedCorrection}
            />
            {numeric('tunerGearRatio')}
          </div>
          {isElectricGuitar(type) && (
            <div className={styles.tripleRow}>
              {electricFields.map((field) => (
                <GuitarSelectField
                  key={field}
                  name={field}
                  label={guitarFieldLabels[field]}
                  options={booleanOptions}
                  disabled={committedCorrection}
                />
              ))}
            </div>
          )}
          <Controller<Values, 'stringSet'>
            name="stringSet"
            render={({ field, fieldState }) => (
              <RelationshipPicker
                label="Installed string set"
                plural="string sets"
                name={field.name}
                onBlur={field.onBlur}
                selectRef={field.ref}
                onChange={field.onChange}
                queryOptions={getStringSetLookupQueryOptions}
                value={field.value}
                fieldError={fieldState.error?.message}
                disabled={committedCorrection}
              />
            )}
          />
          <Controller<Values, 'tunerMachineHead'>
            name="tunerMachineHead"
            render={({ field, fieldState }) => (
              <RelationshipPicker
                label="Installed tuner machine head"
                plural="tuner machine heads"
                name={field.name}
                onBlur={field.onBlur}
                selectRef={field.ref}
                onChange={field.onChange}
                queryOptions={getTunerMachineHeadLookupQueryOptions}
                value={field.value}
                fieldError={fieldState.error?.message}
                disabled={committedCorrection}
              />
            )}
          />
        </div>
      </fieldset>
      <fieldset className={styles.specifications}>
        <legend>Electronics</legend>
        <div className={styles.fields}>
          <div className={styles.pairRow}>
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
          </div>
          <div className={styles.pairRow}>
            <GuitarSelectField
              name="hasOnboardPreamp"
              label={guitarFieldLabels.hasOnboardPreamp}
              options={booleanOptions}
              disabled={committedCorrection}
            />
          </div>
          <GuitarPickupsField disabled={committedCorrection} />
        </div>
      </fieldset>
    </div>
  );
}
