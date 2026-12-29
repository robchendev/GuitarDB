import {
  cachedFilter,
  relationshipFilter,
  choiceFilter,
  booleanFilter,
  numberFilter,
  productFilter,
} from '@/components/entities/filter-options';
import { countryFilter } from '@/config/country-filter';
import {
  filterComparisonDescriptions,
  filterComparisonLabels,
} from '@/config/filter-match-labels';
import {
  pickupLabel,
  PICKUP_SENSING_TECHNOLOGY_LABELS,
  MAGNETIC_COIL_CONSTRUCTION_LABELS,
  PICKUP_POWER_REQUIREMENT_LABELS,
} from '@/types/pickup';
import { getPickupLookupQueryOptions } from '@/lib/entities/get-pickups';
import { getStringSetLookupQueryOptions } from '@/lib/entities/get-string-sets';
import { getTunerMachineHeadLookupQueryOptions } from '@/lib/entities/get-tuner-machine-heads';
import { getSpecificationOptionsQueryOptions } from '@/lib/catalog/get-specification-options';
import {
  guitarFieldLabels,
  guitarHandednessLabels,
} from '../constants/field-labels';
import { guitarMaterialFields } from '../constants/material-fields';
import {
  bodyConstructionLabels,
  fingerboardRadiusTypeLabels,
  guitarTypeLabels,
  neckJointLabels,
  pickupPositionLabels,
} from '../types/specifications';
import type {
  FilterField,
  FilterCategory,
  FilterScope,
  FilterFieldset,
} from '@/types/entity-filters';

export const guitarFilterMatchLabels = {
  isLeftHanded: {
    positive: filterComparisonLabels.eq,
    negative: filterComparisonLabels.ne,
    positiveDescription: filterComparisonDescriptions.eq,
    negativeDescription: filterComparisonDescriptions.ne,
  },
  lockingTuners: { positive: 'Has', negative: "Doesn't have" },
  hasVibrato: { positive: 'Has', negative: "Doesn't have" },
  bridgeStringLocking: { positive: 'Has', negative: "Doesn't have" },
  nutStringLocking: { positive: 'Has', negative: "Doesn't have" },
  supportsCoilSplitting: { positive: 'Has', negative: "Doesn't have" },
  supportsCoilTapping: { positive: 'Has', negative: "Doesn't have" },
  hasOnboardPreamp: { positive: 'Has', negative: "Doesn't have" },
};

const materialFilters = guitarMaterialFields.map(({ key, options }) => ({
  ...cachedFilter(
    `${key}Id`,
    guitarFieldLabels[key],
    'id',
    getSpecificationOptionsQueryOptions,
    (catalog) => catalog[options],
  ),
  pickerLabel: guitarFieldLabels[key].replace(
    / (material|construction \/ grade)$/,
    '',
  ),
}));

const originFilters = [
  relationshipFilter('brandId', guitarFieldLabels.brand, 'brands'),
  relationshipFilter('luthierId', guitarFieldLabels.luthier, 'luthiers'),
  { ...countryFilter, label: guitarFieldLabels.country },
];

const bodyFilters = [
  choiceFilter('guitarType', guitarFieldLabels.guitarType, guitarTypeLabels),
  choiceFilter(
    'bodyConstruction',
    guitarFieldLabels.bodyConstruction,
    bodyConstructionLabels,
  ),
  {
    ...booleanFilter(
      'isLeftHanded',
      guitarHandednessLabels.left,
      guitarFilterMatchLabels.isLeftHanded,
    ),
    pickerLabel: guitarFieldLabels.isLeftHanded,
  },
  {
    ...cachedFilter(
      'guitarBodyShapeId',
      guitarFieldLabels.guitarBodyShape,
      'id',
      getSpecificationOptionsQueryOptions,
      (catalog) => catalog.bodyShapes,
    ),
    searchableChoices: false,
  },
  {
    ...cachedFilter(
      'guitarBracingTypeId',
      guitarFieldLabels.guitarBracingType,
      'id',
      getSpecificationOptionsQueryOptions,
      (catalog) => catalog.bracingTypes,
    ),
    searchableChoices: false,
  },
];

const dimensionFilters = [
  numberFilter('numberOfStrings', guitarFieldLabels.numberOfStrings, true),
  numberFilter('numberOfFrets', guitarFieldLabels.numberOfFrets, true),
  numberFilter('weightGrams', guitarFieldLabels.weightGrams, true),
  numberFilter('scaleLength', guitarFieldLabels.scaleLength),
  numberFilter('nutWidthMm', guitarFieldLabels.nutWidthMm),
];

const neckFilters = [
  choiceFilter('neckJoint', guitarFieldLabels.neckJoint, neckJointLabels),
  choiceFilter(
    'fingerboardRadiusType',
    guitarFieldLabels.fingerboardRadiusType,
    fingerboardRadiusTypeLabels,
  ),
  numberFilter('fingerboardRadiusMm', guitarFieldLabels.fingerboardRadiusMm),
  numberFilter(
    'fingerboardEndRadiusMm',
    guitarFieldLabels.fingerboardEndRadiusMm,
  ),
];

const hardwareFilters = [
  productFilter(
    'tunerMachineHeadId',
    'Tuner machine head',
    getTunerMachineHeadLookupQueryOptions,
    (options) => options,
  ),
  productFilter(
    'stringSetId',
    guitarFieldLabels.stringSet,
    getStringSetLookupQueryOptions,
    (options) => options,
  ),
  numberFilter('tunerGearRatio', guitarFieldLabels.tunerGearRatio),
  ...(
    [
      'lockingTuners',
      'hasVibrato',
      'bridgeStringLocking',
      'nutStringLocking',
    ] as const
  ).map((key) =>
    booleanFilter(key, guitarFieldLabels[key], guitarFilterMatchLabels[key]),
  ),
];

const electronicsFilters = [
  ...(
    [
      'supportsCoilSplitting',
      'supportsCoilTapping',
      'hasOnboardPreamp',
    ] as const
  ).map((key) =>
    booleanFilter(key, guitarFieldLabels[key], guitarFilterMatchLabels[key]),
  ),
  productFilter('pickupId', 'Pickup', getPickupLookupQueryOptions, (options) =>
    options.map((pickup) => ({ id: pickup.id, name: pickupLabel(pickup) })),
  ),
  choiceFilter('pickupPosition', 'Pickup position', pickupPositionLabels),
  relationshipFilter('pickupBrandId', 'Pickup brand', 'brands'),
  choiceFilter(
    'pickupSensingTechnology',
    'Pickup sensing technology',
    PICKUP_SENSING_TECHNOLOGY_LABELS,
    'enumSet',
  ),
  choiceFilter(
    'pickupMagneticCoilConstruction',
    'Pickup magnetic coil construction',
    MAGNETIC_COIL_CONSTRUCTION_LABELS,
  ),
  choiceFilter(
    'pickupPowerRequirement',
    'Pickup power requirement',
    PICKUP_POWER_REQUIREMENT_LABELS,
  ),
];

const specificationCategories = [
  { key: 'body', label: 'Body', fieldset: 'body', items: bodyFilters },
  {
    key: 'dimensions',
    label: 'Dimensions',
    fieldset: 'dimensions',
    items: dimensionFilters,
  },
  {
    key: 'neck',
    label: 'Neck and fingerboard',
    fieldset: 'neck',
    items: neckFilters,
  },
  {
    key: 'hardware',
    label: 'Hardware',
    fieldset: 'hardware',
    items: hardwareFilters,
  },
  {
    key: 'electronics',
    label: 'Electronics',
    fieldset: 'electronics',
    items: electronicsFilters,
  },
] satisfies FilterCategory[];
const specificationFilters = specificationCategories.flatMap(
  ({ items }) => items,
);

const materialCategories = guitarMaterialFields
  .filter(({ options }) => options === 'materials')
  .map(({ key }) => {
    const keys = new Set<string>(
      guitarMaterialFields
        .filter(
          (field) =>
            field.key === key ||
            ('requires' in field && field.requires === `${key}Id`),
        )
        .map(({ key }) => `${key}Id`),
    );
    return {
      key,
      fieldset: key,
      label: guitarFieldLabels[key].replace(/ material$/, ''),
      items: materialFilters
        .filter((field) => keys.has(field.key))
        .map((field) => {
          const label =
            field.key === `${key}Id` ? 'Material' : 'Construction / Grade';
          return { ...field, label, pickerLabel: label };
        }),
    };
  }) satisfies FilterCategory[];

export const guitarFieldsetMatchLabels: Record<
  string,
  NonNullable<FilterField['matchLabels']>
> = {
  body: {
    positive: 'Matches these body filters.',
    negative: "Doesn't match these body filters.",
  },
  dimensions: {
    positive: 'Matches these dimension filters.',
    negative: "Doesn't match these dimension filters.",
  },
  neck: {
    positive: 'Matches these neck and fingerboard filters.',
    negative: "Doesn't match these neck and fingerboard filters.",
  },
  hardware: {
    positive: 'Matches these hardware filters.',
    negative: "Doesn't match these hardware filters.",
  },
  electronics: {
    positive: 'Matches these electronics filters.',
    negative: "Doesn't match these electronics filters.",
  },
  materials: {
    positive: 'Has materials that match these filters.',
    negative: "Doesn't have materials that match these filters.",
  },
  fingerboardMaterial: {
    positive: 'Has a fingerboard that matches these filters.',
    negative: "Doesn't have a fingerboard that matches these filters.",
  },
  neckMaterial: {
    positive: 'Has a neck that matches these filters.',
    negative: "Doesn't have a neck that matches these filters.",
  },
  topMaterial: {
    positive: 'Has a top that matches these filters.',
    negative: "Doesn't have a top that matches these filters.",
  },
  backMaterial: {
    positive: 'Has a back that matches these filters.',
    negative: "Doesn't have a back that matches these filters.",
  },
  sidesMaterial: {
    positive: 'Has sides that match these filters.',
    negative: "Doesn't have sides that match these filters.",
  },
  bridgeMaterial: {
    positive: 'Has a bridge that matches these filters.',
    negative: "Doesn't have a bridge that matches these filters.",
  },
  bindingMaterial: {
    positive: 'Has binding that matches these filters.',
    negative: "Doesn't have binding that matches these filters.",
  },
  saddleMaterial: {
    positive: 'Has a saddle that matches these filters.',
    negative: "Doesn't have a saddle that matches these filters.",
  },
  nutMaterial: {
    positive: 'Has a nut that matches these filters.',
    negative: "Doesn't have a nut that matches these filters.",
  },
  bridgePinMaterial: {
    positive: 'Has a bridge pin that matches these filters.',
    negative: "Doesn't have a bridge pin that matches these filters.",
  },
  bodyMaterial: {
    positive: 'Has a body that matches these filters.',
    negative: "Doesn't have a body that matches these filters.",
  },
};

export const guitarFilterFieldsets: Record<string, FilterFieldset> = {
  ...Object.fromEntries(
    specificationCategories.map(({ key, label, items }) => {
      const matchLabels = guitarFieldsetMatchLabels[key];
      if (!matchLabels)
        throw new Error('Missing category filter match labels.');
      return [key, { label, fields: items, matchLabels }];
    }),
  ),
  materials: {
    label: 'Materials',
    matchLabels: guitarFieldsetMatchLabels.materials!,
    fields: [],
    parts: materialCategories.map(({ key }) => key),
  },
  ...Object.fromEntries(
    materialCategories.map(({ key, label, items }) => {
      const matchLabels = guitarFieldsetMatchLabels[key];
      if (!matchLabels)
        throw new Error('Missing material filter match labels.');
      return [key, { label, fields: items, matchLabels }];
    }),
  ),
};
export const guitarFilterScopes: Record<string, FilterScope> = {
  brandId: {
    context: 'brands',
    matchLabels: {
      positive: 'Has a brand that matches these filters.',
      negative: "Doesn't have a brand that matches these filters.",
    },
  },
  luthierId: {
    context: 'luthiers',
    matchLabels: {
      positive: 'Has a luthier that matches these filters.',
      negative: "Doesn't have a luthier that matches these filters.",
    },
  },
  pickupId: {
    context: 'pickupMounts',
    matchLabels: {
      positive: 'Has a pickup that matches these filters.',
      negative: "Doesn't have a pickup that matches these filters.",
    },
  },
  pickupBrandId: {
    context: 'brands',
    matchLabels: {
      positive: 'Has a pickup brand that matches these filters.',
      negative: "Doesn't have a pickup brand that matches these filters.",
    },
  },
  stringSetId: {
    context: 'stringSets',
    matchLabels: {
      positive: 'Has a string set that matches these filters.',
      negative: "Doesn't have a string set that matches these filters.",
    },
  },
  tunerMachineHeadId: {
    context: 'tunerMachineHeads',
    matchLabels: {
      positive: 'Has a tuner machine head that matches these filters.',
      negative: "Doesn't have a tuner machine head that matches these filters.",
    },
  },
};

export const guitarFilterFields: FilterField[] = [
  ...originFilters,
  ...specificationFilters,
  ...materialFilters,
  {
    ...numberFilter('soundProfile', 'Sound Profile'),
    valueType: 'soundProfile',
  },
  numberFilter('reviewCount', 'Review count', true),
];

export const guitarFilterCategories: (FilterCategory | FilterField)[] = [
  ...originFilters,
  ...specificationCategories,
  {
    key: 'allMaterials',
    label: 'Materials',
    fieldset: 'materials',
    items: materialCategories,
  },
  {
    ...numberFilter('soundProfile', 'Sound Profile'),
    valueType: 'soundProfile',
  },
  numberFilter('reviewCount', 'Review count', true),
];
