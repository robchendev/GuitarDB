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
import { pickupTypeSchema } from '@/types/pickup';

import { useSavePickup } from '../api/save-pickup';
import {
  pickupFieldLabels,
  pickupFormSchema,
  pickupInput,
  type PickupFormProps,
  type PickupValues,
} from '../types/pickup';

function PickupFields() {
  const { field } = useController<PickupValues, 'brand'>({ name: 'brand' });
  const {
    register,
    formState: { errors },
  } = useFormContext<PickupValues>();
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
      <div>
        <label htmlFor="pickup-type">{pickupFieldLabels.type}</label>{' '}
        <select
          id="pickup-type"
          className={fieldStyles.input}
          {...register('type')}
          aria-invalid={Boolean(errors.type)}
          aria-describedby={errors.type ? 'pickup-type-error' : undefined}
        >
          <option value="">Select a pickup type</option>
          {pickupTypeSchema.options.map((type) => (
            <option key={type}>{type}</option>
          ))}
        </select>
        {errors.type && (
          <p
            id="pickup-type-error"
            className={fieldStyles.invalidFeedback}
            role="alert"
          >
            {errors.type.message}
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
        type: loaded?.type ?? '',
        description: loaded?.description ?? '',
      }}
      unchanged={(values) =>
        loaded !== null &&
        (!('comment' in loaded) || values.comment === loaded.comment) &&
        values.name === loaded.name &&
        values.brand?.id === loaded.brand?.id &&
        values.type === (loaded.type ?? '') &&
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
        <PickupFields />
      </RevisionFields>
    </EntityForm>
  );
}
