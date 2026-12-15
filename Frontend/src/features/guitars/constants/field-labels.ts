import { revisionFieldLabels } from '@/constants/revision-field-labels';

export const guitarFieldLabels = {
  ...revisionFieldLabels,
  brand: 'Brand',
  luthier: 'Luthier',
  country: 'Made in',
  guitarType: 'Guitar type',
  guitarBodyShape: 'Body shape',
  guitarBracingType: 'Bracing',
  numberOfStrings: 'Number of strings',
  numberOfFrets: 'Number of frets',
  scaleLength: 'Scale length (mm)',
  isLeftHanded: 'Handedness',
  weightGrams: 'Weight (g)',
  fingerboardMaterial: 'Fingerboard material',
  fingerboardMaterialConstructionGrade: 'Fingerboard construction / grade',
  neckMaterial: 'Neck material',
  neckMaterialConstructionGrade: 'Neck construction / grade',
  topMaterial: 'Top material',
  topMaterialConstructionGrade: 'Top construction / grade',
  backMaterial: 'Back material',
  backMaterialConstructionGrade: 'Back construction / grade',
  sidesMaterial: 'Sides material',
  sidesMaterialConstructionGrade: 'Sides construction / grade',
  bridgeMaterial: 'Bridge material',
  bridgeMaterialConstructionGrade: 'Bridge construction / grade',
  bindingMaterial: 'Binding material',
  saddleMaterial: 'Saddle material',
  nutMaterial: 'Nut material',
  bridgePinMaterial: 'Bridge pin material',
};

export const guitarHandednessLabels = {
  left: 'Left-handed',
  right: 'Right-handed',
};
