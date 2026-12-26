import { useState } from 'react';
import { Controller } from 'react-hook-form';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router';

import { CountrySelect } from '@/components/catalog/country-select';
import { EntityForm } from '@/components/entities/entity-form';
import { RevisionFields } from '@/components/entities/revision-fields';
import { WebsiteLinkFields } from '@/components/entities/website-link-fields';
import { entityFieldHints } from '@/constants/entity-field-hints';
import { luthierRevisionPath } from '@/config/paths';
import { draftOptions } from '@/lib/drafts';

import { useSaveLuthier } from '../api/save-luthier';
import { luthierFieldLabels } from '../constants/field-labels';
import type { FormProps, Values } from '../types/editor';
import { formSchema, revisionInput } from '../types/editor';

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
      revisionVersion={loaded && 'version' in loaded ? loaded.version : null}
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
        revisionInput,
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
        websites: loaded?.websites.map((url) => ({ url })) ?? [],
      }}
      unchanged={(values) =>
        loaded !== null &&
        (!('comment' in loaded) || values.comment === loaded.comment) &&
        values.name === loaded?.name &&
        values.description === (loaded?.description ?? '') &&
        values.countryId === (loaded?.country?.id ?? null) &&
        JSON.stringify(values.websites.map(({ url }) => url)) ===
          JSON.stringify(loaded?.websites ?? [])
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
        <WebsiteLinkFields
          label={luthierFieldLabels.websites}
          hint={entityFieldHints.luthier.websites}
        />
      </RevisionFields>
    </EntityForm>
  );
}
