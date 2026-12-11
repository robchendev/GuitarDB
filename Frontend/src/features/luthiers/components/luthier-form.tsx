import { useState } from 'react';
import { Controller } from 'react-hook-form';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router';

import { CountrySelect } from '@/components/catalog/country-select';
import { EntityForm } from '@/components/entities/entity-form';
import { RevisionFields } from '@/components/entities/revision-fields';
import { entityFieldHints } from '@/constants/entity-field-hints';
import { luthierRevisionPath } from '@/config/paths';
import { draftOptions } from '@/lib/drafts';

import { useSaveLuthier } from '../api/save-luthier';
import { luthierFieldLabels } from '../constants/field-labels';
import type { FormProps, Values } from '../types/editor';
import { formSchema } from '../types/editor';

export function LuthierForm({
  mode,
  id,
  initial,
  reload,
  reloading,
  revertVersion,
}: FormProps) {
  const [loaded] = useState(initial);
  const rowVersion =
    loaded && 'rowVersion' in loaded ? loaded.rowVersion : undefined;
  const mutation = useSaveLuthier(mode, id, rowVersion);
  const navigate = useNavigate();
  return (
    <EntityForm<Values>
      label="Luthier"
      mode={mode}
      revertVersion={revertVersion}
      id={id}
      schema={formSchema}
      draft={draftOptions<Values>(
        'luthiers',
        mode,
        loaded,
        loaded && 'luthierId' in loaded
          ? loaded.luthierId
          : mode === 'edit'
            ? id
            : null,
      )}
      defaultValues={{
        name: loaded?.name ?? '',
        description: loaded?.description ?? '',
        comment:
          revertVersion !== undefined
            ? `Revert to version ${revertVersion}`
            : mode === 'create'
              ? 'Initial revision'
              : loaded && 'comment' in loaded
                ? loaded.comment
                : '',
        countryId: loaded?.country?.id ?? null,
      }}
      unchanged={(values) =>
        loaded !== null &&
        (!('comment' in loaded) || values.comment === loaded.comment) &&
        values.name === loaded?.name &&
        values.description === (loaded?.description ?? '') &&
        values.countryId === (loaded?.country?.id ?? null)
      }
      pending={mutation.isPending}
      error={mutation.error}
      reload={reload}
      reloading={reloading}
      onSubmit={(input, markSubmitted) => {
        mutation.mutate(input, {
          onSuccess: (snapshot) => {
            markSubmitted();
            toast.success(
              snapshot.status === 'Committed'
                ? 'Revision committed.'
                : mode === 'revision'
                  ? `Luthier revision ID ${snapshot.id} successfully updated! It will be reviewed shortly.`
                  : `Luthier revision ID ${snapshot.id} successfully created! It will be reviewed by the moderation team shortly for Luthier ${mode === 'create' ? 'Creation' : 'Update'}.`,
            );
            void navigate(luthierRevisionPath(snapshot));
          },
        });
      }}
    >
      <RevisionFields
        labels={luthierFieldLabels}
        hints={entityFieldHints.luthier}
      >
        <Controller<Values, 'countryId'>
          name="countryId"
          render={({ field }) => (
            <CountrySelect
              label={luthierFieldLabels.country}
              hint={entityFieldHints.luthier.country}
              value={field.value}
              selectedCountry={loaded?.country ?? null}
              onChange={field.onChange}
            />
          )}
        />
      </RevisionFields>
    </EntityForm>
  );
}
