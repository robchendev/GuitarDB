import {
  GuitarType,
  hasResonantBody,
  isAcousticGuitar,
  type GuitarType as GuitarTypeValue,
} from '../types/specifications';

export const guitarMaterialFields = [
  { key: 'fingerboardMaterial', options: 'materials' },
  {
    key: 'fingerboardMaterialConstructionGrade',
    options: 'materialConstructionGrades',
    requires: 'fingerboardMaterialId',
  },
  { key: 'neckMaterial', options: 'materials' },
  {
    key: 'neckMaterialConstructionGrade',
    options: 'materialConstructionGrades',
    requires: 'neckMaterialId',
  },
  { key: 'topMaterial', options: 'materials' },
  {
    key: 'topMaterialConstructionGrade',
    options: 'materialConstructionGrades',
    requires: 'topMaterialId',
  },
  { key: 'backMaterial', options: 'materials' },
  {
    key: 'backMaterialConstructionGrade',
    options: 'materialConstructionGrades',
    requires: 'backMaterialId',
  },
  { key: 'sidesMaterial', options: 'materials' },
  {
    key: 'sidesMaterialConstructionGrade',
    options: 'materialConstructionGrades',
    requires: 'sidesMaterialId',
  },
  { key: 'bridgeMaterial', options: 'materials' },
  {
    key: 'bridgeMaterialConstructionGrade',
    options: 'materialConstructionGrades',
    requires: 'bridgeMaterialId',
  },
  { key: 'bindingMaterial', options: 'materials' },
  { key: 'saddleMaterial', options: 'materials' },
  { key: 'nutMaterial', options: 'materials' },
  { key: 'bridgePinMaterial', options: 'materials' },
  { key: 'bodyMaterial', options: 'materials' },
] as const;

export function isGuitarMaterialApplicable(
  key: (typeof guitarMaterialFields)[number]['key'],
  type: GuitarTypeValue | undefined,
) {
  if (key === 'bodyMaterial') return type === GuitarType.SolidBodyElectric;
  if (
    key.startsWith('topMaterial') ||
    key.startsWith('backMaterial') ||
    key.startsWith('sidesMaterial')
  )
    return hasResonantBody(type);
  if (key === 'bridgePinMaterial') return isAcousticGuitar(type);
  return true;
}
