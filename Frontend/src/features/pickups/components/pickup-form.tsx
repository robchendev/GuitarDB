import { useState } from 'react';
import { useFormContext } from 'react-hook-form';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router';

import { EntityForm } from '@/components/entities/entity-form';
import { RevisionFields } from '@/components/entities/revision-fields';
import { TextInput } from '@/components/ui/form/text-input';
import { pickupRevisionPath } from '@/config/paths';
import { draftOptions } from '@/lib/drafts';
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
  const {
    register,
    formState: { errors },
  } = useFormContext<PickupValues>();
  return (
    <>
      <TextInput
        label={pickupFieldLabels.maker}
        {...register('maker')}
        required
        error={errors.maker?.message}
      />
      <div>
        <label htmlFor="pickup-type">{pickupFieldLabels.type}</label>{' '}
        <select
          id="pickup-type"
          {...register('type')}
          required
          aria-invalid={Boolean(errors.type)}
          aria-describedby={errors.type ? 'pickup-type-error' : undefined}
        >
          <option value="">Select a pickup type</option>
          {pickupTypeSchema.options.map((type) => (
            <option key={type}>{type}</option>
          ))}
        </select>
        {errors.type && <p id="pickup-type-error">{errors.type.message}</p>}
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
      revertVersion={revertVersion}
      id={id}
      schema={pickupFormSchema}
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
      defaultValues={{
        name: loaded?.name ?? '',
        maker: loaded?.maker ?? '',
        type: loaded?.type ?? '',
        description: loaded?.description ?? '',
        comment:
          revertVersion !== undefined
            ? `Revert to version ${revertVersion}`
            : mode === 'create'
              ? 'Initial revision'
              : loaded && 'comment' in loaded
                ? loaded.comment
                : '',
      }}
      unchanged={(values) =>
        loaded !== null &&
        (!('comment' in loaded) || values.comment === loaded.comment) &&
        values.name === loaded.name &&
        values.maker === loaded.maker &&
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
    >
      <RevisionFields
        labels={pickupFieldLabels}
        hints={{
          name: 'Enter the pickup model.',
          description: 'Describe the pickup.',
          comment: 'Summarize your changes and include sources if available.',
        }}
      >
        <PickupFields />
      </RevisionFields>
    </EntityForm>
  );
}
