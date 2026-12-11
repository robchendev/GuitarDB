import { useId, useMemo, useState } from 'react';
import { Controller } from 'react-hook-form';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router';

import { CountrySelect } from '@/components/catalog/country-select';
import { EntityForm } from '@/components/entities/entity-form';
import { RevisionFields } from '@/components/entities/revision-fields';
import fieldStyles from '@/components/ui/form/field.module.css';
import { entityFieldHints } from '@/constants/entity-field-hints';
import { guitaristRevisionPath } from '@/config/paths';
import { draftOptions } from '@/lib/drafts';

import { useSaveGuitarist } from '../api/save-guitarist';
import { guitaristFieldLabels } from '../constants/field-labels';
import { genders } from '../constants/genders';
import type { FormProps, Values } from '../types/editor';
import { formSchema, revisionInput } from '../types/editor';

import { GuitaristExternalLinkFields } from './guitarist-external-link-fields';
import { GuitaristRelationships } from './guitarist-relationships';

export function GuitaristForm({
  mode,
  id,
  initial,
  reload,
  reloading,
  revertVersion,
}: FormProps) {
  const genderId = useId();
  const [loaded] = useState(initial);
  const dependencies =
    loaded && 'dependencies' in loaded ? loaded.dependencies : [];
  const pendingGuitars = dependencies
    .filter((item) => item.field === 'guitars')
    .map((item) => ({
      revisionId: item.revisionId,
      isPrimary: item.isPrimary,
      startDate: item.startDate,
      endDate: item.endDate,
    }));
  const pendingBrands = dependencies
    .filter((item) => item.field === 'brands')
    .map((item) => ({
      revisionId: item.revisionId,
      startDate: item.startDate,
      endDate: item.endDate,
    }));
  const pendingLuthiers = dependencies
    .filter((item) => item.field === 'luthiers')
    .map((item) => ({
      revisionId: item.revisionId,
      startDate: item.startDate,
      endDate: item.endDate,
    }));
  const loadedGuitars = useMemo(
    () => new Map(loaded?.guitars.map((guitar) => [guitar.id, guitar]) ?? []),
    [loaded],
  );
  const loadedBrands = useMemo(
    () => new Map(loaded?.brands.map((brand) => [brand.id, brand]) ?? []),
    [loaded],
  );
  const loadedLuthiers = useMemo(
    () =>
      new Map(loaded?.luthiers.map((luthier) => [luthier.id, luthier]) ?? []),
    [loaded],
  );
  const rowVersion =
    loaded && 'rowVersion' in loaded ? loaded.rowVersion : undefined;
  const mutation = useSaveGuitarist(mode, id, rowVersion);
  const navigate = useNavigate();
  return (
    <EntityForm<Values>
      label="Guitarist"
      mode={mode}
      revertVersion={revertVersion}
      id={id}
      schema={formSchema}
      draft={draftOptions<Values>(
        'guitarists',
        mode,
        loaded,
        loaded && 'guitaristId' in loaded
          ? loaded.guitaristId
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
        gender: loaded?.gender ?? null,
        websites: loaded?.websites.map((url) => ({ url })) ?? [],
        platforms: loaded?.platforms ?? [],
        guitars:
          loaded?.guitars.map((guitar) => ({
            guitarId: guitar.id,
            isPrimary: guitar.isPrimary,
            startDate: guitar.startDate,
            endDate: guitar.endDate,
          })) ?? [],
        brands:
          loaded?.brands.map((brand) => ({
            brandId: brand.id,
            startDate: brand.startDate,
            endDate: brand.endDate,
          })) ?? [],
        luthiers:
          loaded?.luthiers.map((luthier) => ({
            luthierId: luthier.id,
            startDate: luthier.startDate,
            endDate: luthier.endDate,
          })) ?? [],
        pendingGuitars,
        pendingBrands,
        pendingLuthiers,
      }}
      unchanged={(values) =>
        loaded !== null &&
        (!('comment' in loaded) || values.comment === loaded.comment) &&
        values.name === loaded?.name &&
        values.description === (loaded?.description ?? '') &&
        values.countryId === (loaded?.country?.id ?? null) &&
        values.gender === (loaded?.gender ?? null) &&
        JSON.stringify(values.websites.map(({ url }) => url)) ===
          JSON.stringify(loaded?.websites ?? []) &&
        JSON.stringify(values.platforms) ===
          JSON.stringify(loaded?.platforms ?? []) &&
        JSON.stringify(values.pendingGuitars) ===
          JSON.stringify(pendingGuitars) &&
        JSON.stringify(values.pendingBrands) ===
          JSON.stringify(pendingBrands) &&
        JSON.stringify(values.pendingLuthiers) ===
          JSON.stringify(pendingLuthiers) &&
        values.guitars.length === loaded?.guitars.length &&
        values.guitars.every((guitar) => {
          const original = loadedGuitars.get(guitar.guitarId);
          return (
            original?.isPrimary === guitar.isPrimary &&
            original.startDate === guitar.startDate &&
            original.endDate === guitar.endDate
          );
        }) &&
        values.brands.length === loaded?.brands.length &&
        values.brands.every((brand) => {
          const original = loadedBrands.get(brand.brandId);
          return (
            original?.startDate === brand.startDate &&
            original.endDate === brand.endDate
          );
        }) &&
        values.luthiers.length === loaded?.luthiers.length &&
        values.luthiers.every((luthier) => {
          const original = loadedLuthiers.get(luthier.luthierId);
          return (
            original?.startDate === luthier.startDate &&
            original.endDate === luthier.endDate
          );
        })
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
                  ? `Guitarist revision ID ${snapshot.id} successfully updated! It will be reviewed shortly.`
                  : `Guitarist revision ID ${snapshot.id} successfully created! It will be reviewed by the moderation team shortly for Guitarist ${mode === 'create' ? 'Creation' : 'Update'}.`,
            );
            void navigate(guitaristRevisionPath(snapshot));
          },
        });
      }}
    >
      <RevisionFields
        labels={guitaristFieldLabels}
        hints={entityFieldHints.guitarist}
      >
        <Controller<Values, 'countryId'>
          name="countryId"
          render={({ field }) => (
            <CountrySelect
              label={guitaristFieldLabels.country}
              hint={entityFieldHints.guitarist.country}
              value={field.value}
              selectedCountry={loaded?.country ?? null}
              onChange={field.onChange}
            />
          )}
        />
        <Controller<Values, 'gender'>
          name="gender"
          render={({ field, fieldState }) => (
            <div className={fieldStyles.control}>
              <label htmlFor={genderId}>{guitaristFieldLabels.gender}</label>
              {entityFieldHints.guitarist.gender && (
                <p id={`${genderId}-hint`} className={fieldStyles.hint}>
                  {entityFieldHints.guitarist.gender}
                </p>
              )}
              <select
                {...field}
                id={genderId}
                className={fieldStyles.input}
                value={field.value ?? ''}
                onChange={(event) =>
                  field.onChange(
                    event.target.value === ''
                      ? null
                      : Number(event.target.value),
                  )
                }
                aria-invalid={Boolean(fieldState.error)}
                aria-describedby={
                  fieldState.error
                    ? 'guitarist-gender-error'
                    : entityFieldHints.guitarist.gender
                      ? `${genderId}-hint`
                      : undefined
                }
              >
                <option value="">Not specified</option>
                {genders.map((gender) => (
                  <option key={gender.id} value={gender.id}>
                    {gender.name}
                  </option>
                ))}
              </select>
              {fieldState.error && (
                <p id="guitarist-gender-error" role="alert">
                  {fieldState.error.message}
                </p>
              )}
            </div>
          )}
        />
        <GuitaristRelationships initial={loaded} dependencies={dependencies} />
        <GuitaristExternalLinkFields />
      </RevisionFields>
    </EntityForm>
  );
}
