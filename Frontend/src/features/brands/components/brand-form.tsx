import { useState } from 'react';
import { Controller } from 'react-hook-form';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router';

import { CountrySelect } from '@/components/catalog/country-select';
import { EntityForm } from '@/components/entities/entity-form';
import { RevisionFields } from '@/components/entities/revision-fields';
import { WebsiteLinkFields } from '@/components/entities/website-link-fields';
import { entityFieldHints } from '@/constants/entity-field-hints';
import { brandRevisionPath } from '@/config/paths';
import { draftOptions } from '@/lib/drafts';

import { useSaveBrand } from '../api/save-brand';
import { brandFieldLabels } from '../constants/field-labels';
import type { FormProps, Values } from '../types/editor';
import { formSchema, revisionInput } from '../types/editor';

export function BrandForm({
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
  const mutation = useSaveBrand(mode, id, rowVersion);
  const navigate = useNavigate();
  return (
    <EntityForm<Values>
      label="Brand"
      mode={mode}
      revisionVersion={loaded && 'version' in loaded ? loaded.version : null}
      revertVersion={revertVersion}
      id={id}
      schema={formSchema}
      draft={draftOptions<Values>(
        'brands',
        mode,
        loaded,
        loaded && 'brandId' in loaded
          ? loaded.brandId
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
            void navigate(brandRevisionPath(snapshot));
          },
        });
      }}
    >
      <RevisionFields labels={brandFieldLabels} hints={entityFieldHints.brand}>
        <Controller<Values, 'countryId'>
          name="countryId"
          render={({ field }) => (
            <CountrySelect
              label={brandFieldLabels.country}
              hint={entityFieldHints.brand.country}
              value={field.value}
              selectedCountry={loaded?.country ?? null}
              onChange={field.onChange}
            />
          )}
        />
        <WebsiteLinkFields
          label={brandFieldLabels.websites}
          hint={entityFieldHints.brand.websites}
        />
      </RevisionFields>
    </EntityForm>
  );
}
