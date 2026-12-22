import { Link, NavLink } from 'react-router';

import {
  cachedFilter,
  countryFilter,
  relationshipFilter,
} from '@/components/entities/filter-options';
import type { EntityDefinition, EntityField } from '@/types/entities';
import type { FilterCategory } from '@/types/entity-filters';
import { pickupLabel, type PickupExcerpt } from '@/types/pickup';
import { stringSetLabel } from '@/types/string-set';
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
import { guitarMaterialFields } from '../constants/material-fields';
import {
  guitarSchema,
  type Guitar,
  type GuitarDirectory,
} from '../types/guitar';
import type { GuitarDiff, GuitarRevision } from '../types/revisions';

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
function pickupList(pickups: PickupExcerpt[] = []) {
  return pickups.length === 0 ? null : (
    <ul className={styles.pickups}>
      {pickups.map((pickup) => (
        <li key={pickup.id}>
          <Link to={`/pickups/${pickup.id}`}>{pickupLabel(pickup)}</Link>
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
    before: pickupList(
      before.pickups?.filter(
        ({ id }) => !after.pickups?.some((p) => p.id === id),
      ),
    ),
    after: pickupList(
      after.pickups?.filter(
        ({ id }) => !before.pickups?.some((p) => p.id === id),
      ),
    ),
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

const specifications: EntityField<Guitar>[] = [
  {
    key: 'guitarType',
    label: guitarFieldLabels.guitarType,
    value: (record) => lookupLabel(record.guitarType),
  },
  {
    key: 'guitarBodyShape',
    label: guitarFieldLabels.guitarBodyShape,
    value: (record) => lookupLabel(record.guitarBodyShape),
  },
  {
    key: 'guitarBracingType',
    label: guitarFieldLabels.guitarBracingType,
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
];
const materials: EntityField<Guitar>[] = guitarMaterialFields.map(
  ({ key }) => ({
    key,
    label: guitarFieldLabels[key],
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
const specificationFilters = [
  cachedFilter(
    'guitarBodyShapeId',
    guitarFieldLabels.guitarBodyShape,
    'id',
    getSpecificationOptionsQueryOptions,
    (catalog) => catalog.bodyShapes,
  ),
  cachedFilter(
    'guitarBracingTypeId',
    guitarFieldLabels.guitarBracingType,
    'id',
    getSpecificationOptionsQueryOptions,
    (catalog) => catalog.bracingTypes,
  ),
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
  navigation: (id) => (
    <>
      <NavLink to={`/guitars/${id}/sound-profiles`} end>
        SP Votes
      </NavLink>
      <NavLink to={`/guitars/${id}/reviews`} end>
        Reviews
      </NavLink>
    </>
  ),
  get: getGuitarQueryOptions,
  revision: getGuitarRevisionQueryOptions,
  diff: getGuitarDiffQueryOptions,
  history: getGuitarHistoryQueryOptions,
  useDirectory: useGuitars,
  filterFields: [...originFilters, ...specificationFilters, ...materialFilters],
  filterCategories: [
    ...originFilters,
    ...specificationFilters,
    ...materialCategories,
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
    { key: 'votes', label: 'Votes', value: ({ votes }) => votes || null },
  ],
  detailFields: [brand, luthier, country],
  detailSections: [
    {
      title: 'Specifications',
      fields: [...specifications, pickups, stringSet],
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
    ...materials,
  ],
};
