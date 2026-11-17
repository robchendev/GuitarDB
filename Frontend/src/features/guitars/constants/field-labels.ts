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
};

export const guitarHandednessLabels = {
  left: 'Left-handed',
  right: 'Right-handed',
};
