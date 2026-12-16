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
] as const;
