import { useState } from 'react';
import { Controller } from 'react-hook-form';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router';

import { revisionPath } from '@/config/paths';
import { CountrySelect } from '@/components/catalog/country-select';
import { EntityForm } from '@/components/entities/entity-form';
import { RevisionFields } from '@/components/entities/revision-fields';
import { getBrandsQueryOptions } from '@/lib/catalog/get-brands';
import { getLuthiersQueryOptions } from '@/lib/catalog/get-luthiers';

import { useSaveGuitar } from '../api/save-guitar';
import { guitarFieldLabels } from '../constants/field-labels';
import type { FormProps, Values } from '../types/editor';
import { formSchema } from '../types/editor';

import { GuitarRelationshipField } from './guitar-relationship-field';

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
        brandId: loaded?.brand?.id ?? null,
        brandSearch: loaded?.brand?.name ?? '',
        luthierId: loaded?.luthier?.id ?? null,
        luthierSearch: loaded?.luthier?.name ?? '',
        countryId: loaded?.country?.id ?? null,
      }}
      unchanged={(values) =>
        Boolean(loaded) &&
        values.name === loaded?.name &&
        values.description === (loaded?.description ?? '') &&
        values.brandId === (loaded?.brand?.id ?? null) &&
        values.luthierId === (loaded?.luthier?.id ?? null) &&
        values.countryId === (loaded?.country?.id ?? null)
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
            brandId: input.brandId,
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
      <RevisionFields labels={guitarFieldLabels}>
        <GuitarRelationshipField
          relationship="brand"
          queryOptions={getBrandsQueryOptions}
        />
        <GuitarRelationshipField
          relationship="luthier"
          queryOptions={getLuthiersQueryOptions}
        />
        <Controller<Values, 'countryId'>
          name="countryId"
          render={({ field }) => (
            <CountrySelect
              label={guitarFieldLabels.country}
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
