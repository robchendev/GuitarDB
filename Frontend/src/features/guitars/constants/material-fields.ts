export const guitarMaterialFields = [
  { key: 'fingerboardMaterial', options: 'materials' },
  {
    key: 'fingerboardMaterialConstruction',
    options: 'materialConstructions',
    requires: 'fingerboardMaterialId',
  },
  {
    key: 'fingerboardMaterialGrade',
    options: 'materialGrades',
    requires: 'fingerboardMaterialId',
  },
  { key: 'neckMaterial', options: 'materials' },
  {
    key: 'neckMaterialConstruction',
    options: 'materialConstructions',
    requires: 'neckMaterialId',
  },
  {
    key: 'neckMaterialGrade',
    options: 'materialGrades',
    requires: 'neckMaterialId',
  },
  { key: 'topMaterial', options: 'materials' },
  {
    key: 'topMaterialConstruction',
    options: 'materialConstructions',
    requires: 'topMaterialId',
  },
  {
    key: 'topMaterialGrade',
    options: 'materialGrades',
    requires: 'topMaterialId',
  },
  { key: 'backMaterial', options: 'materials' },
  {
    key: 'backMaterialConstruction',
    options: 'materialConstructions',
    requires: 'backMaterialId',
  },
  {
    key: 'backMaterialGrade',
    options: 'materialGrades',
    requires: 'backMaterialId',
  },
  { key: 'sidesMaterial', options: 'materials' },
  {
    key: 'sidesMaterialConstruction',
    options: 'materialConstructions',
    requires: 'sidesMaterialId',
  },
  {
    key: 'sidesMaterialGrade',
    options: 'materialGrades',
    requires: 'sidesMaterialId',
  },
  { key: 'bridgeMaterial', options: 'materials' },
  {
    key: 'bridgeMaterialConstruction',
    options: 'materialConstructions',
    requires: 'bridgeMaterialId',
  },
  {
    key: 'bridgeMaterialGrade',
    options: 'materialGrades',
    requires: 'bridgeMaterialId',
  },
  { key: 'bindingMaterial', options: 'materials' },
  { key: 'saddleMaterial', options: 'materials' },
  { key: 'nutMaterial', options: 'materials' },
  { key: 'bridgePinMaterial', options: 'materials' },
] as const;
