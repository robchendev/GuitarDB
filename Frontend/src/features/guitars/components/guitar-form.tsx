import { useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router';

import { revisionPath } from '@/config/paths';
import { EntityForm } from '@/components/entities/entity-form';
import { RevisionFields } from '@/components/entities/revision-fields';

import { useSaveGuitar } from '../api/save-guitar';
import type { FormProps, Values } from '../types/editor';
import { formSchema } from '../types/editor';

import { GuitarFields } from './guitar-fields';

export function GuitarForm({
  mode,
  id,
  initial,
  reload,
  reloading,
}: FormProps) {
  const [loaded] = useState(initial);
  const rowVersion =
    loaded && 'rowVersion' in loaded ? loaded.rowVersion : undefined;
  const mutation = useSaveGuitar(mode, id, rowVersion);
  const navigate = useNavigate();
  return (
    <EntityForm<Values>
      label="Guitar"
      mode={mode}
      id={id}
      schema={formSchema}
      defaultValues={{
        name: loaded?.name ?? '',
        description: loaded?.description ?? '',
        comment:
          mode === 'create'
            ? 'Initial revision'
            : loaded && 'comment' in loaded
              ? loaded.comment
              : '',
        luthierId: loaded?.luthier?.id ?? null,
        luthierSearch: loaded?.luthier?.name ?? '',
        countryId: loaded?.country?.id ?? null,
      }}
      unchanged={(values) =>
        Boolean(loaded) &&
        values.name === loaded?.name &&
        values.description === (loaded?.description ?? '') &&
        values.luthierId === (loaded?.luthier?.id ?? null)
      }
      pending={mutation.isPending}
      error={mutation.error}
      reload={reload}
      reloading={reloading}
      onSubmit={(input) => {
        mutation.mutate(
          {
            name: input.name,
            description: input.description,
            comment: input.comment,
            luthierId: input.luthierId,
            countryId: input.countryId,
          },
          {
            onSuccess: (snapshot) => {
              toast.success(
                mode === 'revision'
                  ? `Guitar revision ID ${snapshot.id} successfully updated! It will be reviewed shortly.`
                  : `Guitar revision ID ${snapshot.id} successfully created! It will be reviewed by the moderation team shortly for Guitar ${mode === 'create' ? 'Creation' : 'Update'}.`,
              );
              void navigate(revisionPath(snapshot));
            },
          },
        );
      }}
    >
      <RevisionFields>{mode !== 'create' && <GuitarFields />}</RevisionFields>
    </EntityForm>
  );
}
