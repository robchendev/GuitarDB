import { useState } from 'react';
import { useController, useFormContext } from 'react-hook-form';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router';

import { EntityForm } from '@/components/entities/entity-form';
import { RelationshipPicker } from '@/components/entities/relationship-picker';
import { RevisionFields } from '@/components/entities/revision-fields';
import fieldStyles from '@/components/ui/form/field.module.css';
import { pickupRevisionPath } from '@/config/paths';
import { draftOptions } from '@/lib/drafts';
import { getBrandsQueryOptions } from '@/lib/entities/get-brands';
import {
  MAGNETIC_COIL_CONSTRUCTION_LABELS,
  PICKUP_POWER_REQUIREMENT_LABELS,
  PICKUP_SENSING_TECHNOLOGY_LABELS,
  PickupSensingTechnology,
  magneticCoilConstructionSchema,
  pickupPowerRequirementSchema,
  pickupSensingTechnologySchema,
} from '@/types/pickup';

import { useSavePickup } from '../api/save-pickup';
import {
  pickupFieldLabels,
  pickupFormSchema,
  pickupInput,
  type PickupFormProps,
  type PickupValues,
} from '../types/pickup';

function optionalClassification(value: unknown) {
  return value === null || value === '' ? null : Number(value);
}

function PickupFields({
  classificationsDisabled,
}: {
  classificationsDisabled: boolean;
}) {
  const { field } = useController<PickupValues, 'brand'>({ name: 'brand' });
  const { field: technologiesField } = useController<
    PickupValues,
    'sensingTechnologies'
  >({ name: 'sensingTechnologies' });
  const {
    field: { ref: magneticCoilRef, ...magneticCoilField },
  } = useController<PickupValues, 'magneticCoilConstruction'>({
    name: 'magneticCoilConstruction',
  });
  const {
    field: { ref: powerRef, ...powerField },
  } = useController<PickupValues, 'powerRequirement'>({
    name: 'powerRequirement',
  });
  const {
    setValue,
    formState: { errors },
  } = useFormContext<PickupValues>();
  const technologies = technologiesField.value ?? [];
  return (
    <>
      <RelationshipPicker
        label={pickupFieldLabels.brand}
        plural="brands"
        name={field.name}
        onBlur={field.onBlur}
        selectRef={field.ref}
        onChange={field.onChange}
        queryOptions={getBrandsQueryOptions}
        value={field.value}
        fieldError={errors.brand?.message}
      />
      <div
        role="group"
        aria-labelledby="pickup-sensing-technologies-label"
        aria-describedby={
          errors.sensingTechnologies
            ? 'pickup-sensing-technologies-error'
            : undefined
        }
      >
        <p id="pickup-sensing-technologies-label">
          {pickupFieldLabels.sensingTechnologies}
        </p>
        {pickupSensingTechnologySchema.options.map((technology, index) => (
          <label key={technology}>
            <input
              type="checkbox"
              name={technologiesField.name}
              ref={index === 0 ? technologiesField.ref : undefined}
              onBlur={technologiesField.onBlur}
              checked={technologies.includes(technology)}
              disabled={classificationsDisabled}
              aria-invalid={Boolean(errors.sensingTechnologies)}
              aria-describedby={
                errors.sensingTechnologies
                  ? 'pickup-sensing-technologies-error'
                  : undefined
              }
              onChange={(event) => {
                const selected = event.target.checked
                  ? [...technologies, technology]
                  : technologies.filter((value) => value !== technology);
                technologiesField.onChange(selected.length ? selected : null);
                if (
                  technology === PickupSensingTechnology.Magnetic &&
                  !event.target.checked
                )
                  setValue('magneticCoilConstruction', null, {
                    shouldDirty: true,
                    shouldValidate: true,
                  });
              }}
            />
            {PICKUP_SENSING_TECHNOLOGY_LABELS[technology]}
          </label>
        ))}
        {errors.sensingTechnologies && (
          <p
            id="pickup-sensing-technologies-error"
            className={fieldStyles.invalidFeedback}
            role="alert"
          >
            {errors.sensingTechnologies.message}
          </p>
        )}
      </div>
      {technologies.includes(PickupSensingTechnology.Magnetic) && (
        <div>
          <label htmlFor="pickup-magnetic-coil-construction">
            {pickupFieldLabels.magneticCoilConstruction}
          </label>
          <select
            id="pickup-magnetic-coil-construction"
            className={fieldStyles.input}
            name={magneticCoilField.name}
            ref={magneticCoilRef}
            onBlur={magneticCoilField.onBlur}
            value={magneticCoilField.value ?? ''}
            onChange={(event) =>
              magneticCoilField.onChange(
                optionalClassification(event.target.value),
              )
            }
            disabled={classificationsDisabled}
            aria-invalid={Boolean(errors.magneticCoilConstruction)}
            aria-describedby={
              errors.magneticCoilConstruction
                ? 'pickup-magnetic-coil-construction-error'
                : undefined
            }
          >
            <option value="">Unknown</option>
            {magneticCoilConstructionSchema.options.map((construction) => (
              <option key={construction} value={construction}>
                {MAGNETIC_COIL_CONSTRUCTION_LABELS[construction]}
              </option>
            ))}
          </select>
          {errors.magneticCoilConstruction && (
            <p
              id="pickup-magnetic-coil-construction-error"
              className={fieldStyles.invalidFeedback}
              role="alert"
            >
              {errors.magneticCoilConstruction.message}
            </p>
          )}
        </div>
      )}
      <div>
        <label htmlFor="pickup-power-requirement">
          {pickupFieldLabels.powerRequirement}
        </label>
        <select
          id="pickup-power-requirement"
          className={fieldStyles.input}
          name={powerField.name}
          ref={powerRef}
          onBlur={powerField.onBlur}
          value={powerField.value ?? ''}
          onChange={(event) =>
            powerField.onChange(optionalClassification(event.target.value))
          }
          disabled={classificationsDisabled}
          aria-invalid={Boolean(errors.powerRequirement)}
          aria-describedby={
            errors.powerRequirement
              ? 'pickup-power-requirement-error'
              : undefined
          }
        >
          <option value="">Unknown</option>
          {pickupPowerRequirementSchema.options.map((powerRequirement) => (
            <option key={powerRequirement} value={powerRequirement}>
              {PICKUP_POWER_REQUIREMENT_LABELS[powerRequirement]}
            </option>
          ))}
        </select>
        {errors.powerRequirement && (
          <p
            id="pickup-power-requirement-error"
            className={fieldStyles.invalidFeedback}
            role="alert"
          >
            {errors.powerRequirement.message}
          </p>
        )}
      </div>
    </>
  );
}

export function PickupForm({
  mode,
  id,
  initial,
  reload,
  reloading,
  revertVersion,
}: PickupFormProps) {
  const [loaded] = useState(initial);
  const correctingCommittedRevision =
    mode === 'revision' &&
    loaded !== null &&
    'status' in loaded &&
    loaded.status === 'Committed';
  const rowVersion =
    loaded && 'rowVersion' in loaded ? loaded.rowVersion : undefined;
  const mutation = useSavePickup(mode, id, rowVersion);
  const navigate = useNavigate();

  return (
    <EntityForm<PickupValues>
      label="Pickup"
      mode={mode}
      revisionVersion={loaded && 'version' in loaded ? loaded.version : null}
      id={id}
      schema={pickupFormSchema}
      defaultValues={{
        name: loaded?.name ?? '',
        comment:
          revertVersion !== undefined
            ? `Revert to version ${revertVersion}`
            : mode === 'create'
              ? 'Initial revision'
              : loaded && 'comment' in loaded
                ? loaded.comment
                : '',
        brand: loaded?.brand ?? null,
        sensingTechnologies: loaded?.sensingTechnologies ?? null,
        magneticCoilConstruction: loaded?.magneticCoilConstruction ?? null,
        powerRequirement: loaded?.powerRequirement ?? null,
        description: loaded?.description ?? '',
      }}
      unchanged={(values) =>
        loaded !== null &&
        (!('comment' in loaded) || values.comment === loaded.comment) &&
        values.name === loaded.name &&
        values.brand?.id === loaded.brand?.id &&
        (values.sensingTechnologies === null
          ? loaded.sensingTechnologies === null
          : loaded.sensingTechnologies !== null &&
            values.sensingTechnologies.length ===
              loaded.sensingTechnologies.length &&
            values.sensingTechnologies.every(
              (technology, index) =>
                technology === loaded.sensingTechnologies?.[index],
            )) &&
        values.magneticCoilConstruction === loaded.magneticCoilConstruction &&
        values.powerRequirement === loaded.powerRequirement &&
        values.description === (loaded.description ?? '')
      }
      pending={mutation.isPending}
      error={mutation.error}
      reload={reload}
      reloading={reloading}
      onSubmit={(input, markSubmitted) => {
        mutation.mutate(input, {
          onSuccess: (snapshot) => {
            markSubmitted();
            toast.success('Revision committed.');
            void navigate(pickupRevisionPath(snapshot));
          },
        });
      }}
      revertVersion={revertVersion}
      draft={draftOptions(
        'pickups',
        mode,
        loaded,
        loaded && 'pickupId' in loaded
          ? loaded.pickupId
          : mode === 'edit'
            ? id
            : null,
        pickupInput,
      )}
    >
      <RevisionFields
        labels={pickupFieldLabels}
        hints={{
          name: 'Enter the pickup model.',
          comment: 'Summarize your changes and include sources if available.',
          description: 'Describe the pickup.',
        }}
      >
        <PickupFields classificationsDisabled={correctingCommittedRevision} />
      </RevisionFields>
    </EntityForm>
  );
}
