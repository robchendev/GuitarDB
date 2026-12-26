import { useState } from 'react';
import { useController, useFormContext } from 'react-hook-form';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router';

import { EntityForm } from '@/components/entities/entity-form';
import { RelationshipPicker } from '@/components/entities/relationship-picker';
import { RevisionFields } from '@/components/entities/revision-fields';
import { draftOptions } from '@/lib/drafts';
import { getBrandsQueryOptions } from '@/lib/entities/get-brands';
import { queryClient } from '@/lib/react-query';

import { useSaveTunerMachineHead } from '../api/save-tuner-machine-head';
import {
  tunerMachineHeadFieldLabels,
  tunerMachineHeadFormSchema,
  tunerMachineHeadInput,
  type TunerMachineHeadFormProps,
  type TunerMachineHeadValues,
} from '../types/tuner-machine-head';

function TunerMachineHeadFields() {
  const { field } = useController<TunerMachineHeadValues, 'brand'>({
    name: 'brand',
  });
  const {
    formState: { errors },
  } = useFormContext<TunerMachineHeadValues>();
  return (
    <RelationshipPicker
      label={tunerMachineHeadFieldLabels.brand}
      plural="brands"
      name={field.name}
      onBlur={field.onBlur}
      selectRef={field.ref}
      onChange={field.onChange}
      queryOptions={getBrandsQueryOptions}
      value={field.value}
      fieldError={errors.brand?.message}
    />
  );
}

export function TunerMachineHeadForm({
  mode,
  id,
  initial,
  reload,
  reloading,
  revertVersion,
}: TunerMachineHeadFormProps) {
  const [loaded] = useState(initial);
  const rowVersion =
    loaded && 'rowVersion' in loaded ? loaded.rowVersion : undefined;
  const mutation = useSaveTunerMachineHead(mode, id, rowVersion);
  const navigate = useNavigate();
  const draft = draftOptions(
    'tuner-machine-heads',
    mode,
    loaded,
    loaded && 'tunerMachineHeadId' in loaded
      ? loaded.tunerMachineHeadId
      : mode === 'edit'
        ? id
        : null,
    tunerMachineHeadInput,
  );
  if (draft)
    draft.onPublish = () =>
      queryClient.invalidateQueries({ queryKey: ['guitars'] });
  return (
    <EntityForm<TunerMachineHeadValues>
      label="Tuner machine head"
      mode={mode}
      revisionVersion={loaded && 'version' in loaded ? loaded.version : null}
      id={id}
      schema={tunerMachineHeadFormSchema}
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
        description: loaded?.description ?? '',
      }}
      unchanged={(values) =>
        loaded !== null &&
        (!('comment' in loaded) || values.comment === loaded.comment) &&
        values.name === loaded.name &&
        values.brand?.id === loaded.brand?.id &&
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
            void navigate(
              `/tuner-machine-heads/${snapshot.tunerMachineHeadId ?? 'new'}/revisions/${snapshot.id}`,
            );
          },
        });
      }}
      revertVersion={revertVersion}
      draft={draft}
    >
      <RevisionFields labels={tunerMachineHeadFieldLabels}>
        <TunerMachineHeadFields />
      </RevisionFields>
    </EntityForm>
  );
}
