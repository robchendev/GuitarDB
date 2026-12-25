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
import { stringSetLabel } from '@/types/string-set';

import { useSaveGuitar } from '../api/save-guitar';
import { guitarFieldLabels } from '../constants/field-labels';
import { guitarMaterialFields } from '../constants/material-fields';
import type { FormProps, Values } from '../types/editor';
import { formSchema } from '../types/editor';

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
  const rowVersion =
    loaded && 'rowVersion' in loaded ? loaded.rowVersion : undefined;
  const mutation = useSaveGuitar(mode, id, rowVersion);
  const loadedPickupIds = new Set(loaded?.pickups?.map(({ id }) => id));
  const navigate = useNavigate();
  return (
    <EntityForm<Values>
      label="Guitar"
      mode={mode}
      revisionVersion={loaded && 'version' in loaded ? loaded.version : null}
      id={id}
      schema={formSchema}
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
        description: loaded?.description ?? '',
        brandId: loaded?.brand?.id ?? null,
        brandSearch: loaded?.brand?.name ?? '',
        luthierId: loaded?.luthier?.id ?? null,
        luthierSearch: loaded?.luthier?.name ?? '',
        pickups: loaded?.pickups ?? [],
        stringSet: loaded?.stringSet
          ? { id: loaded.stringSet.id, name: stringSetLabel(loaded.stringSet) }
          : null,
        countryId: loaded?.country?.id ?? null,
        guitarTypeId: loaded?.guitarType?.id ?? null,
        guitarBodyShapeId: loaded?.guitarBodyShape?.id ?? null,
        guitarBracingTypeId: loaded?.guitarBracingType?.id ?? null,
        numberOfStrings: loaded?.numberOfStrings ?? null,
        numberOfFrets: loaded?.numberOfFrets ?? null,
        scaleLength: loaded?.scaleLength ?? null,
        isLeftHanded: loaded?.isLeftHanded ?? null,
        weightGrams: loaded?.weightGrams ?? null,
        fingerboardMaterialId: loaded?.fingerboardMaterial?.id ?? null,
        fingerboardMaterialConstructionGradeId:
          loaded?.fingerboardMaterialConstructionGrade?.id ?? null,
        neckMaterialId: loaded?.neckMaterial?.id ?? null,
        neckMaterialConstructionGradeId:
          loaded?.neckMaterialConstructionGrade?.id ?? null,
        topMaterialId: loaded?.topMaterial?.id ?? null,
        topMaterialConstructionGradeId:
          loaded?.topMaterialConstructionGrade?.id ?? null,
        backMaterialId: loaded?.backMaterial?.id ?? null,
        backMaterialConstructionGradeId:
          loaded?.backMaterialConstructionGrade?.id ?? null,
        sidesMaterialId: loaded?.sidesMaterial?.id ?? null,
        sidesMaterialConstructionGradeId:
          loaded?.sidesMaterialConstructionGrade?.id ?? null,
        bridgeMaterialId: loaded?.bridgeMaterial?.id ?? null,
        bridgeMaterialConstructionGradeId:
          loaded?.bridgeMaterialConstructionGrade?.id ?? null,
        bindingMaterialId: loaded?.bindingMaterial?.id ?? null,
        saddleMaterialId: loaded?.saddleMaterial?.id ?? null,
        nutMaterialId: loaded?.nutMaterial?.id ?? null,
        bridgePinMaterialId: loaded?.bridgePinMaterial?.id ?? null,
      }}
      unchanged={(values) =>
        loaded !== null &&
        (!('comment' in loaded) || values.comment === loaded.comment) &&
        values.name === loaded?.name &&
        values.description === (loaded?.description ?? '') &&
        values.brandId === (loaded?.brand?.id ?? null) &&
        values.luthierId === (loaded?.luthier?.id ?? null) &&
        values.countryId === (loaded?.country?.id ?? null) &&
        values.guitarTypeId === (loaded?.guitarType?.id ?? null) &&
        values.guitarBodyShapeId === (loaded?.guitarBodyShape?.id ?? null) &&
        values.guitarBracingTypeId ===
          (loaded?.guitarBracingType?.id ?? null) &&
        values.numberOfStrings === (loaded?.numberOfStrings ?? null) &&
        values.numberOfFrets === (loaded?.numberOfFrets ?? null) &&
        values.scaleLength === (loaded?.scaleLength ?? null) &&
        values.isLeftHanded === (loaded?.isLeftHanded ?? null) &&
        values.weightGrams === (loaded?.weightGrams ?? null) &&
        values.pickups.length === loadedPickupIds.size &&
        values.pickups.every(({ id }) => loadedPickupIds.has(id)) &&
        values.stringSet?.id === loaded.stringSet?.id &&
        guitarMaterialFields.every(
          ({ key }) => values[`${key}Id`] === (loaded?.[key]?.id ?? null),
        )
      }
      pending={mutation.isPending}
      error={mutation.error}
      reload={reload}
      reloading={reloading}
      onSubmit={(input, markSubmitted) => {
        const content = {
          name: input.name,
          comment: input.comment,
          baseRevisionId: input.baseRevisionId,
          description: input.description,
          brandId: input.brandId,
          luthierId: input.luthierId,
          pickupIds: input.pickups.map(({ id }) => id),
          stringSetId: input.stringSet?.id ?? null,
          countryId: input.countryId,
          guitarTypeId: input.guitarTypeId,
          guitarBodyShapeId: input.guitarBodyShapeId,
          guitarBracingTypeId: input.guitarBracingTypeId,
          numberOfStrings: input.numberOfStrings,
          numberOfFrets: input.numberOfFrets,
          scaleLength: input.scaleLength,
          isLeftHanded: input.isLeftHanded,
          weightGrams: input.weightGrams,
          fingerboardMaterialId: input.fingerboardMaterialId,
          fingerboardMaterialConstructionGradeId:
            input.fingerboardMaterialConstructionGradeId,
          neckMaterialId: input.neckMaterialId,
          neckMaterialConstructionGradeId:
            input.neckMaterialConstructionGradeId,
          topMaterialId: input.topMaterialId,
          topMaterialConstructionGradeId: input.topMaterialConstructionGradeId,
          backMaterialId: input.backMaterialId,
          backMaterialConstructionGradeId:
            input.backMaterialConstructionGradeId,
          sidesMaterialId: input.sidesMaterialId,
          sidesMaterialConstructionGradeId:
            input.sidesMaterialConstructionGradeId,
          bridgeMaterialId: input.bridgeMaterialId,
          bridgeMaterialConstructionGradeId:
            input.bridgeMaterialConstructionGradeId,
          bindingMaterialId: input.bindingMaterialId,
          saddleMaterialId: input.saddleMaterialId,
          nutMaterialId: input.nutMaterialId,
          bridgePinMaterialId: input.bridgePinMaterialId,
        };
        mutation.mutate(content, {
          onSuccess: (snapshot) => {
            markSubmitted();
            toast.success('Revision committed.');
            void navigate(revisionPath(snapshot));
          },
        });
      }}
      revertVersion={revertVersion}
      draft={draftOptions<Values>(
        'guitars',
        mode,
        loaded,
        loaded && 'guitarId' in loaded
          ? loaded.guitarId
          : mode === 'edit'
            ? id
            : null,
        ({ name, comment, pickups, stringSet, ...values }) => ({
          name,
          comment,
          ...values,
          pickupIds: pickups.map(({ id }) => id),
          stringSetId: stringSet?.id ?? null,
          brandSearch: undefined,
          luthierSearch: undefined,
        }),
      )}
    >
      <RevisionFields
        labels={guitarFieldLabels}
        hints={entityFieldHints.guitar}
      >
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
              onChange={field.onChange}
              hint={entityFieldHints.guitar.country}
              selectedCountry={loaded?.country ?? null}
            />
          )}
        />
        <GuitarSpecifications initial={loaded} />
        <GuitarPickupsField />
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
            />
          )}
        />
        <GuitarMaterials initial={loaded} />
      </RevisionFields>
    </EntityForm>
  );
}
