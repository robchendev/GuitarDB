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
      revertVersion={revertVersion}
      id={id}
      schema={formSchema}
      draft={draftOptions<Values>(
        'guitars',
        mode,
        loaded,
        loaded && 'guitarId' in loaded
          ? loaded.guitarId
          : mode === 'edit'
            ? id
            : null,
        ({ pickups, stringSet, ...values }) => ({
          ...values,
          pickupIds: pickups.map(({ id }) => id),
          stringSetId: stringSet?.id ?? null,
          brandSearch: undefined,
          luthierSearch: undefined,
        }),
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
        fingerboardMaterialConstructionId:
          loaded?.fingerboardMaterialConstruction?.id ?? null,
        fingerboardMaterialGradeId:
          loaded?.fingerboardMaterialGrade?.id ?? null,
        neckMaterialId: loaded?.neckMaterial?.id ?? null,
        neckMaterialConstructionId:
          loaded?.neckMaterialConstruction?.id ?? null,
        neckMaterialGradeId: loaded?.neckMaterialGrade?.id ?? null,
        topMaterialId: loaded?.topMaterial?.id ?? null,
        topMaterialConstructionId: loaded?.topMaterialConstruction?.id ?? null,
        topMaterialGradeId: loaded?.topMaterialGrade?.id ?? null,
        backMaterialId: loaded?.backMaterial?.id ?? null,
        backMaterialConstructionId:
          loaded?.backMaterialConstruction?.id ?? null,
        backMaterialGradeId: loaded?.backMaterialGrade?.id ?? null,
        sidesMaterialId: loaded?.sidesMaterial?.id ?? null,
        sidesMaterialConstructionId:
          loaded?.sidesMaterialConstruction?.id ?? null,
        sidesMaterialGradeId: loaded?.sidesMaterialGrade?.id ?? null,
        bridgeMaterialId: loaded?.bridgeMaterial?.id ?? null,
        bridgeMaterialConstructionId:
          loaded?.bridgeMaterialConstruction?.id ?? null,
        bridgeMaterialGradeId: loaded?.bridgeMaterialGrade?.id ?? null,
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
          baseRevisionId: input.baseRevisionId,
          name: input.name,
          description: input.description,
          comment: input.comment,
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
          fingerboardMaterialConstructionId:
            input.fingerboardMaterialConstructionId,
          fingerboardMaterialGradeId: input.fingerboardMaterialGradeId,
          neckMaterialId: input.neckMaterialId,
          neckMaterialConstructionId: input.neckMaterialConstructionId,
          neckMaterialGradeId: input.neckMaterialGradeId,
          topMaterialId: input.topMaterialId,
          topMaterialConstructionId: input.topMaterialConstructionId,
          topMaterialGradeId: input.topMaterialGradeId,
          backMaterialId: input.backMaterialId,
          backMaterialConstructionId: input.backMaterialConstructionId,
          backMaterialGradeId: input.backMaterialGradeId,
          sidesMaterialId: input.sidesMaterialId,
          sidesMaterialConstructionId: input.sidesMaterialConstructionId,
          sidesMaterialGradeId: input.sidesMaterialGradeId,
          bridgeMaterialId: input.bridgeMaterialId,
          bridgeMaterialConstructionId: input.bridgeMaterialConstructionId,
          bridgeMaterialGradeId: input.bridgeMaterialGradeId,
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
              hint={entityFieldHints.guitar.country}
              value={field.value}
              selectedCountry={loaded?.country ?? null}
              onChange={field.onChange}
            />
          )}
        />
        <GuitarSpecifications initial={loaded} />
        <GuitarPickupsField />
        <Controller<Values, 'stringSet'>
          name="stringSet"
          render={({ field }) => (
            <RelationshipPicker
              label="Installed string set"
              plural="string sets"
              value={field.value}
              onChange={field.onChange}
              queryOptions={getStringSetLookupQueryOptions}
            />
          )}
        />
        <GuitarMaterials initial={loaded} />
      </RevisionFields>
    </EntityForm>
  );
}
