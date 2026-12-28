import { Link } from 'react-router';

import {
  cachedFilter,
  countryFilter,
  relationshipFilter,
  choiceFilter,
  booleanFilter,
  numberFilter,
  productFilter,
} from '@/components/entities/filter-options';
import type { EntityDefinition, EntityField } from '@/types/entities';
import type { FilterCategory } from '@/types/entity-filters';
import {
  pickupLabel,
  PICKUP_SENSING_TECHNOLOGY_LABELS,
  MAGNETIC_COIL_CONSTRUCTION_LABELS,
  PICKUP_POWER_REQUIREMENT_LABELS,
} from '@/types/pickup';
import { stringSetLabel } from '@/types/string-set';
import { tunerMachineHeadLabel } from '@/types/tuner-machine-head';
import { getPickupLookupQueryOptions } from '@/lib/entities/get-pickups';
import { getStringSetLookupQueryOptions } from '@/lib/entities/get-string-sets';
import { getTunerMachineHeadLookupQueryOptions } from '@/lib/entities/get-tuner-machine-heads';
import { getSpecificationOptionsQueryOptions } from '@/lib/catalog/get-specification-options';
import { lookupLabel } from '@/utils/lookup';

import { getGuitarQueryOptions } from '../api/get-guitar';
import { useGuitars } from '../api/get-guitars';
import { getGuitarRevisionQueryOptions } from '../api/get-revision';
import { getGuitarDiffQueryOptions } from '../api/get-revision-diff';
import { getGuitarHistoryQueryOptions } from '../api/get-revision-history';
import {
  guitarFieldLabels,
  guitarHandednessLabels,
} from '../constants/field-labels';
import {
  guitarMaterialFields,
  isGuitarMaterialApplicable,
} from '../constants/material-fields';
import {
  guitarSchema,
  type Guitar,
  type GuitarDirectory,
  type PickupInstallation,
} from '../types/guitar';
import type { GuitarDiff, GuitarRevision } from '../types/revisions';
import {
  bodyConstructionLabels,
  FingerboardRadiusType,
  fingerboardRadiusTypeLabels,
  GuitarType,
  guitarTypeLabels,
  hasResonantBody,
  isAcousticGuitar,
  isElectricGuitar,
  neckJointLabels,
  pickupPositionLabels,
} from '../types/specifications';
import { magneticPickupConfiguration } from '../types/pickup-configuration';

import { GuitarNavigation } from './guitar-navigation';
import styles from './guitar-definition.module.css';

const brand = {
  key: 'brand',
  label: guitarFieldLabels.brand,
  value: (record: Pick<Guitar, 'brand'>) =>
    record.brand ? (
      <Link to={`/brands/${record.brand.id}`}>{lookupLabel(record.brand)}</Link>
    ) : null,
};
const luthier = {
  key: 'luthier',
  label: guitarFieldLabels.luthier,
  value: (record: Pick<Guitar, 'luthier'>) =>
    record.luthier ? (
      <Link to={`/luthiers/${record.luthier.id}`}>
        {lookupLabel(record.luthier)}
      </Link>
    ) : null,
};
const country = {
  key: 'country',
  label: guitarFieldLabels.country,
  value: (record: Pick<Guitar, 'country'>) => lookupLabel(record.country),
};
function pickupList(pickups: PickupInstallation[]) {
  return pickups.length === 0 ? null : (
    <ul className={styles.pickups}>
      {pickups.map(({ ordinal, pickup, pickupText, position }) => (
        <li key={ordinal}>
          {pickup ? (
            <Link to={`/pickups/${pickup.id}`}>{pickupLabel(pickup)}</Link>
          ) : (
            pickupText
          )}
          {position !== null && ` · ${pickupPositionLabels[position]}`}
        </li>
      ))}
    </ul>
  );
}

const pickups: EntityField<Guitar> = {
  key: 'pickups',
  label: 'Factory pickups',
  value: (record) => pickupList(record.pickups),
  compare: (before, after) => ({
    before: pickupList(before.pickups),
    after: pickupList(after.pickups),
  }),
};

const stringSet: EntityField<Guitar> = {
  key: 'stringSet',
  label: 'Installed string set',
  value: ({ stringSet }) =>
    stringSet ? (
      <Link to={`/string-sets/${stringSet.id}`}>
        {stringSetLabel(stringSet)}
      </Link>
    ) : null,
};

const tunerMachineHead: EntityField<Guitar> = {
  key: 'tunerMachineHead',
  label: 'Tuner machine head',
  value: ({ tunerMachineHead }) =>
    tunerMachineHead ? (
      <Link to={`/tuner-machine-heads/${tunerMachineHead.id}`}>
        {tunerMachineHeadLabel(tunerMachineHead)}
      </Link>
    ) : null,
};

const specifications: EntityField<Guitar>[] = [
  {
    key: 'guitarType',
    label: guitarFieldLabels.guitarType,
    value: (record) => guitarTypeLabels[record.guitarType],
  },
  {
    key: 'bodyConstruction',
    label: guitarFieldLabels.bodyConstruction,
    visible: ({ guitarType }) =>
      guitarType === GuitarType.HollowOrSemiHollowElectric,
    value: ({ bodyConstruction }) =>
      bodyConstruction === null
        ? null
        : bodyConstructionLabels[bodyConstruction],
  },
  {
    key: 'guitarBodyShape',
    label: guitarFieldLabels.guitarBodyShape,
    value: (record) => lookupLabel(record.guitarBodyShape),
  },
  {
    key: 'guitarBracingType',
    label: guitarFieldLabels.guitarBracingType,
    visible: ({ guitarType }) => hasResonantBody(guitarType),
    value: (record) => lookupLabel(record.guitarBracingType),
  },
  {
    key: 'numberOfStrings',
    label: guitarFieldLabels.numberOfStrings,
    value: (record) => record.numberOfStrings,
  },
  {
    key: 'numberOfFrets',
    label: guitarFieldLabels.numberOfFrets,
    value: (record) => record.numberOfFrets,
  },
  {
    key: 'scaleLength',
    label: guitarFieldLabels.scaleLength,
    value: (record) => record.scaleLength,
  },
  {
    key: 'isLeftHanded',
    label: guitarFieldLabels.isLeftHanded,
    value: (record) =>
      record.isLeftHanded === null
        ? null
        : record.isLeftHanded
          ? guitarHandednessLabels.left
          : guitarHandednessLabels.right,
  },
  {
    key: 'weightGrams',
    label: guitarFieldLabels.weightGrams,
    value: (record) => record.weightGrams,
  },
  ...(
    [
      'nutWidthMm',
      'fingerboardRadiusMm',
      'fingerboardEndRadiusMm',
      'tunerGearRatio',
    ] as const
  ).map((key) => ({
    key,
    label: guitarFieldLabels[key],
    visible: ({ fingerboardRadiusType }: Guitar) => {
      if (key === 'fingerboardRadiusMm')
        return (
          fingerboardRadiusType === FingerboardRadiusType.Constant ||
          fingerboardRadiusType === FingerboardRadiusType.Compound
        );
      if (key === 'fingerboardEndRadiusMm')
        return fingerboardRadiusType === FingerboardRadiusType.Compound;
      return true;
    },
    value: (record: Guitar) => record[key],
  })),
  {
    key: 'neckJoint',
    label: guitarFieldLabels.neckJoint,
    value: ({ neckJoint }) =>
      neckJoint === null ? null : neckJointLabels[neckJoint],
  },
  {
    key: 'fingerboardRadiusType',
    label: guitarFieldLabels.fingerboardRadiusType,
    value: ({ fingerboardRadiusType }) =>
      fingerboardRadiusType === null
        ? null
        : fingerboardRadiusTypeLabels[fingerboardRadiusType],
  },
  ...(
    [
      'lockingTuners',
      'hasOnboardPreamp',
      'hasVibrato',
      'bridgeStringLocking',
      'nutStringLocking',
      'supportsCoilSplitting',
      'supportsCoilTapping',
    ] as const
  ).map((key) => ({
    key,
    label: guitarFieldLabels[key],
    visible: ({ guitarType }: Guitar) =>
      key === 'lockingTuners' ||
      key === 'hasOnboardPreamp' ||
      key === 'supportsCoilSplitting' ||
      key === 'supportsCoilTapping' ||
      isElectricGuitar(guitarType),
    value: (record: Guitar) =>
      record[key] === null ? null : record[key] ? 'Yes' : 'No',
  })),
];
const materials: EntityField<Guitar>[] = guitarMaterialFields.map(
  ({ key }) => ({
    key,
    label: guitarFieldLabels[key],
    visible: ({ guitarType }) => isGuitarMaterialApplicable(key, guitarType),
    value: (record) => lookupLabel(record[key]),
  }),
);
const materialDetails: EntityField<Guitar>[] = guitarMaterialFields.map(
  ({ key, options }) => {
    const path =
      options === 'materials' ? '/materials' : '/material-construction-grades';
    return {
      key,
      label: guitarFieldLabels[key],
      visible: ({ guitarType }) => isGuitarMaterialApplicable(key, guitarType),
      value: (record) => {
        const material = record[key];
        return material ? (
          <Link to={`${path}/${material.id}`}>{material.name}</Link>
        ) : null;
      },
    };
  },
);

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
  relationshipFilter('brandId', guitarFieldLabels.brand, 'brands', true),
  relationshipFilter('luthierId', guitarFieldLabels.luthier, 'luthiers', true),
  { ...countryFilter, label: guitarFieldLabels.country, quick: false },
];
const bodyFilters = [
  {
    ...choiceFilter(
      'guitarType',
      guitarFieldLabels.guitarType,
      guitarTypeLabels,
    ),
    fixedChoices: true,
  },
  {
    ...choiceFilter(
      'bodyConstruction',
      guitarFieldLabels.bodyConstruction,
      bodyConstructionLabels,
    ),
    fixedChoices: true,
  },
  {
    ...booleanFilter('isLeftHanded', guitarFieldLabels.isLeftHanded),
    values: [
      { id: true, name: guitarHandednessLabels.left },
      { id: false, name: guitarHandednessLabels.right },
    ],
  },
  {
    ...cachedFilter(
      'guitarBodyShapeId',
      guitarFieldLabels.guitarBodyShape,
      'id',
      getSpecificationOptionsQueryOptions,
      (catalog) => catalog.bodyShapes,
    ),
    fixedChoices: true,
  },
  {
    ...cachedFilter(
      'guitarBracingTypeId',
      guitarFieldLabels.guitarBracingType,
      'id',
      getSpecificationOptionsQueryOptions,
      (catalog) => catalog.bracingTypes,
    ),
    fixedChoices: true,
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
  {
    ...choiceFilter('neckJoint', guitarFieldLabels.neckJoint, neckJointLabels),
    fixedChoices: true,
  },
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
    stringSet.label,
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
  ).map((key) => booleanFilter(key, guitarFieldLabels[key])),
];
const electronicsFilters = [
  ...(
    [
      'supportsCoilSplitting',
      'supportsCoilTapping',
      'hasOnboardPreamp',
    ] as const
  ).map((key) => booleanFilter(key, guitarFieldLabels[key])),
  productFilter('pickupId', 'Pickup', getPickupLookupQueryOptions, (options) =>
    options.map((pickup) => ({ id: pickup.id, name: pickupLabel(pickup) })),
  ),
  choiceFilter('pickupPosition', 'Pickup position', pickupPositionLabels),
  relationshipFilter('pickupBrandId', 'Pickup brand', 'brands'),
  choiceFilter(
    'pickupSensingTechnology',
    'Pickup sensing technology',
    PICKUP_SENSING_TECHNOLOGY_LABELS,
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
const specificationFilters = [
  ...bodyFilters,
  ...dimensionFilters,
  ...neckFilters,
  ...hardwareFilters,
  ...electronicsFilters,
];
const materialCategories: FilterCategory[] = [
  { key: 'materials', label: 'Material' },
  { key: 'materialConstructionGrades', label: 'Construction / Grade' },
].map(({ key, label }) => ({
  key,
  label,
  items: materialFilters.filter(
    (_, index) => guitarMaterialFields[index]?.options === key,
  ),
}));

function specificationFields(...keys: (keyof Guitar)[]) {
  return keys.flatMap((key) =>
    specifications.filter((field) => field.key === key),
  );
}

export const guitarDefinition: EntityDefinition<
  Guitar,
  GuitarRevision,
  GuitarDiff,
  GuitarDirectory
> = {
  label: 'Guitar',
  plural: 'Guitars',
  path: '/guitars',
  fieldLabels: guitarFieldLabels,
  navigation: (id) => <GuitarNavigation id={id} />,
  get: getGuitarQueryOptions,
  revision: getGuitarRevisionQueryOptions,
  diff: getGuitarDiffQueryOptions,
  history: getGuitarHistoryQueryOptions,
  useDirectory: useGuitars,
  filterFields: [
    ...originFilters,
    ...specificationFilters,
    ...materialFilters,
    {
      ...numberFilter('soundProfile', 'Sound Profile'),
      valueType: 'soundProfile',
    },
    numberFilter('reviewCount', 'Review count', true),
  ],
  filterCategories: [
    ...originFilters,
    { key: 'body', label: 'Body', items: bodyFilters },
    { key: 'dimensions', label: 'Dimensions', items: dimensionFilters },
    { key: 'neck', label: 'Neck and fingerboard', items: neckFilters },
    { key: 'hardware', label: 'Hardware', items: hardwareFilters },
    { key: 'electronics', label: 'Electronics', items: electronicsFilters },
    { key: 'allMaterials', label: 'Materials', items: materialCategories },
    {
      ...numberFilter('soundProfile', 'Sound Profile'),
      valueType: 'soundProfile',
    },
    numberFilter('reviewCount', 'Review count', true),
  ],
  entityId: (revision) => revision.guitarId,
  revisionContent: (revision) => guitarSchema.parse(revision),
  directoryFields: [
    {
      key: 'maker',
      label: 'Maker',
      value: ({ brand, luthier }) =>
        brand || luthier ? (
          <>
            {brand && <Link to={`/brands/${brand.id}`}>{brand.name}</Link>}
            {brand && luthier && ', '}
            {luthier && (
              <Link to={`/luthiers/${luthier.id}`}>{luthier.name}</Link>
            )}
          </>
        ) : null,
    },
    {
      key: 'votes',
      label: 'Votes',
      value: ({ votes, guitarType }) =>
        isAcousticGuitar(guitarType) ? votes || null : null,
    },
  ],
  detailFields: [brand, luthier, country],
  detailSections: [
    {
      title: 'Body',
      fields: specificationFields(
        'guitarType',
        'guitarBodyShape',
        'bodyConstruction',
        'guitarBracingType',
        'isLeftHanded',
      ),
    },
    {
      title: 'Dimensions',
      fields: specificationFields(
        'numberOfStrings',
        'numberOfFrets',
        'weightGrams',
        'scaleLength',
        'nutWidthMm',
      ),
    },
    {
      title: 'Neck and fingerboard',
      fields: specificationFields(
        'neckJoint',
        'fingerboardRadiusType',
        'fingerboardRadiusMm',
        'fingerboardEndRadiusMm',
      ),
    },
    {
      title: 'Hardware',
      fields: [
        ...specificationFields(
          'lockingTuners',
          'tunerGearRatio',
          'hasVibrato',
          'bridgeStringLocking',
          'nutStringLocking',
        ),
        tunerMachineHead,
        stringSet,
      ],
    },
    {
      title: 'Electronics',
      fields: [
        ...specificationFields(
          'supportsCoilSplitting',
          'supportsCoilTapping',
          'hasOnboardPreamp',
        ),
        pickups,
        {
          key: 'magneticPickupConfiguration',
          label: 'Magnetic pickup configuration',
          value: ({ pickups }) => magneticPickupConfiguration(pickups),
        },
      ],
    },
    { title: 'Materials', fields: materialDetails },
  ],
  revisionFields: [
    {
      ...brand,
      value: (record) => lookupLabel(record.brand),
    },
    {
      ...luthier,
      value: (record) => lookupLabel(record.luthier),
    },
    country,
    ...specifications,
    pickups,
    stringSet,
    tunerMachineHead,
    ...materials,
  ],
};
