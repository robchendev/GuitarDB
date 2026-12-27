import { stringSetLabel } from '@/types/string-set';
import { tunerMachineHeadLabel } from '@/types/tuner-machine-head';
import type { EditorMode } from '@/types/entities';
import type { DefaultValues } from 'react-hook-form';

import type { Values } from './editor';
import type { Guitar } from './guitar';
import type { GuitarRevision } from './revisions';
import { GuitarType } from './specifications';

export function guitarDefaultValues(
  loaded: Guitar | GuitarRevision,
  mode: EditorMode,
  revertVersion: number | undefined,
): Values;
export function guitarDefaultValues(
  loaded: null,
  mode: EditorMode,
  revertVersion: number | undefined,
): DefaultValues<Values> & { name: string };
export function guitarDefaultValues(
  loaded: Guitar | GuitarRevision | null,
  mode: EditorMode,
  revertVersion: number | undefined,
): DefaultValues<Values> & { name: string } {
  const values = {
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
    pickups:
      loaded?.pickups.map(({ pickup, pickupText, position }) => ({
        pickupId: pickup?.id ?? null,
        pickup,
        pickupText,
        position,
      })) ?? [],
    stringSet: loaded?.stringSet
      ? { id: loaded.stringSet.id, name: stringSetLabel(loaded.stringSet) }
      : null,
    tunerMachineHead: loaded?.tunerMachineHead
      ? {
          id: loaded.tunerMachineHead.id,
          name: tunerMachineHeadLabel(loaded.tunerMachineHead),
        }
      : null,
    countryId: loaded?.country?.id ?? null,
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
    bodyMaterialId: loaded?.bodyMaterial?.id ?? null,
    bodyConstruction: loaded?.bodyConstruction ?? null,
    nutWidthMm: loaded?.nutWidthMm ?? null,
    neckJoint: loaded?.neckJoint ?? null,
    fingerboardRadiusType: loaded?.fingerboardRadiusType ?? null,
    fingerboardRadiusMm: loaded?.fingerboardRadiusMm ?? null,
    fingerboardEndRadiusMm: loaded?.fingerboardEndRadiusMm ?? null,
    lockingTuners: loaded?.lockingTuners ?? null,
    tunerGearRatio: loaded?.tunerGearRatio ?? null,
    hasVibrato: loaded?.hasVibrato ?? null,
    bridgeStringLocking: loaded?.bridgeStringLocking ?? null,
    nutStringLocking: loaded?.nutStringLocking ?? null,
    supportsCoilSplitting: loaded?.supportsCoilSplitting ?? null,
    supportsCoilTapping: loaded?.supportsCoilTapping ?? null,
    hasOnboardPreamp: loaded?.hasOnboardPreamp ?? null,
  };
  const acousticValues = {
    ...values,
    bodyMaterialId: null,
    bodyConstruction: null,
    hasVibrato: null,
    bridgeStringLocking: null,
    nutStringLocking: null,
  };
  switch (loaded?.guitarType) {
    case GuitarType.Acoustic:
      return { ...acousticValues, guitarType: GuitarType.Acoustic };
    case GuitarType.Classical:
      return { ...acousticValues, guitarType: GuitarType.Classical };
    case GuitarType.SolidBodyElectric:
      return {
        ...values,
        guitarType: loaded.guitarType,
        bodyConstruction: null,
        guitarBracingTypeId: null,
        topMaterialId: null,
        topMaterialConstructionGradeId: null,
        backMaterialId: null,
        backMaterialConstructionGradeId: null,
        sidesMaterialId: null,
        sidesMaterialConstructionGradeId: null,
        bridgePinMaterialId: null,
      };
    case GuitarType.HollowOrSemiHollowElectric:
      return {
        ...values,
        guitarType: loaded.guitarType,
        bodyMaterialId: null,
        bridgePinMaterialId: null,
      };
    default:
      return acousticValues;
  }
}
