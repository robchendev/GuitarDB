import { useState } from 'react';
import { Controller } from 'react-hook-form';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router';

import { revisionPath } from '@/config/paths';
import { CountrySelect } from '@/components/catalog/country-select';
import { EntityForm } from '@/components/entities/entity-form';
import { RelationshipPicker } from '@/components/entities/relationship-picker';
import { RevisionFields } from '@/components/entities/revision-fields';
import { entityFieldHints } from '@/constants/entity-field-hints';
import { getBrandsQueryOptions } from '@/lib/entities/get-brands';
import { getLuthiersQueryOptions } from '@/lib/entities/get-luthiers';
import { getStringSetLookupQueryOptions } from '@/lib/entities/get-string-sets';
import { draftOptions } from '@/lib/drafts';

import { useSaveGuitar } from '../api/save-guitar';
import { guitarFieldLabels } from '../constants/field-labels';
import type { FormProps, Values } from '../types/editor';
import { formSchema, guitarInput } from '../types/editor';
import { guitarDefaultValues } from '../types/form-values';

import { GuitarRelationshipField } from './guitar-relationship-field';
import { GuitarSpecifications } from './guitar-specifications';
import { GuitarMaterials } from './guitar-materials';
import { GuitarPickupsField } from './guitar-pickups-field';

export function GuitarForm({
  mode,
  id,
  initial,
  reload,
  reloading,
  revertVersion,
}: FormProps) {
  const [loaded] = useState(initial);
  const [hasType, setHasType] = useState(loaded !== null);
  const rowVersion =
    loaded && 'rowVersion' in loaded ? loaded.rowVersion : undefined;
  const mutation = useSaveGuitar(mode, id, rowVersion);
  const committedCorrection =
    mode === 'revision' &&
    loaded !== null &&
    'status' in loaded &&
    loaded.status === 'Committed';
  const loadedValues = loaded
    ? guitarDefaultValues(loaded, mode, revertVersion)
    : null;
  const defaults =
    loadedValues ?? guitarDefaultValues(null, mode, revertVersion);
  const navigate = useNavigate();
  return (
    <EntityForm<Values>
      label="Guitar"
      mode={mode}
      revisionVersion={loaded && 'version' in loaded ? loaded.version : null}
      id={id}
      schema={formSchema}
      defaultValues={defaults}
      unchanged={(values) => {
        if (loaded === null || loadedValues === null) return false;
        return (
          JSON.stringify({
            ...guitarInput(values),
            comment: 'comment' in loaded ? values.comment : undefined,
          }) ===
          JSON.stringify({
            ...guitarInput(loadedValues),
            comment: 'comment' in loaded ? loadedValues.comment : undefined,
          })
        );
      }}
      pending={mutation.isPending}
      error={mutation.error}
      reload={reload}
      reloading={reloading}
      onSubmit={(input, markSubmitted) => {
        mutation.mutate(
          { ...guitarInput(input), baseRevisionId: input.baseRevisionId },
          {
            onSuccess: (snapshot) => {
              markSubmitted();
              toast.success('Revision committed.');
              void navigate(revisionPath(snapshot));
            },
          },
        );
      }}
      revertVersion={revertVersion}
      draft={
        hasType
          ? draftOptions<Values>(
              'guitars',
              mode,
              loaded,
              loaded && 'guitarId' in loaded
                ? loaded.guitarId
                : mode === 'edit'
                  ? id
                  : null,
              guitarInput,
            )
          : undefined
      }
    >
      <RevisionFields
        labels={guitarFieldLabels}
        hints={entityFieldHints.guitar}
      >
        <GuitarRelationshipField
          relationship="brand"
          disabled={committedCorrection}
          queryOptions={getBrandsQueryOptions}
        />
        <GuitarRelationshipField
          relationship="luthier"
          disabled={committedCorrection}
          queryOptions={getLuthiersQueryOptions}
        />
        <Controller<Values, 'countryId'>
          name="countryId"
          render={({ field }) => (
            <CountrySelect
              label={guitarFieldLabels.country}
              value={field.value}
              onChange={field.onChange}
              hint={entityFieldHints.guitar.country}
              selectedCountry={loaded?.country ?? null}
              disabled={committedCorrection}
            />
          )}
        />
        <GuitarSpecifications
          initial={loaded}
          onTypeSelected={setHasType}
          committedCorrection={committedCorrection}
        />
        <GuitarPickupsField disabled={committedCorrection} />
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
        <GuitarMaterials
          initial={loaded}
          committedCorrection={committedCorrection}
        />
      </RevisionFields>
    </EntityForm>
  );
}
