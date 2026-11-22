import { Link } from 'react-router';

import {
  cachedFilter,
  relationshipFilter,
} from '@/components/catalog/filter-options';
import type { EntityDefinition, EntityField } from '@/types/entities';
import { lookupLabel } from '@/utils/lookup';

import { getGuitarQueryOptions } from '../api/get-guitar';
import { useGuitars } from '../api/get-guitars';
import { getGuitarRevisionQueryOptions } from '../api/get-revision';
import { getGuitarDiffQueryOptions } from '../api/get-revision-diff';
import { getGuitarHistoryQueryOptions } from '../api/get-revision-history';
import { getSpecificationOptionsQueryOptions } from '../api/get-specification-options';
import {
  guitarFieldLabels,
  guitarHandednessLabels,
} from '../constants/field-labels';
import { guitarMaterialFields } from '../constants/material-fields';
import type { Guitar } from '../types/guitar';
import type { GuitarDiff, GuitarRevision } from '../types/revisions';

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

export const guitarDefinition: EntityDefinition<
  Guitar,
  GuitarRevision,
  GuitarDiff
> = {
  label: 'Guitar',
  plural: 'Guitars',
  path: '/guitars',
  fieldLabels: guitarFieldLabels,
  get: getGuitarQueryOptions,
  revision: getGuitarRevisionQueryOptions,
  diff: getGuitarDiffQueryOptions,
  history: getGuitarHistoryQueryOptions,
  useDirectory: useGuitars,
  filterFields: [
    relationshipFilter('brandId', guitarFieldLabels.brand, 'brands', true),
    relationshipFilter(
      'luthierId',
      guitarFieldLabels.luthier,
      'luthiers',
      true,
    ),
    cachedFilter(
      'topMaterialId',
      guitarFieldLabels.topMaterial,
      'id',
      getSpecificationOptionsQueryOptions,
      (options) => options.materials,
    ),
    cachedFilter(
      'topMaterialGradeId',
      guitarFieldLabels.topMaterialGrade,
      'id',
      getSpecificationOptionsQueryOptions,
      (options) => options.materialGrades,
    ),
  ],
  entityId: (revision) => revision.guitarId,
  directoryFields: [brand, luthier, country],
  detailFields: [brand, luthier, country, ...specifications, ...materials],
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
    ...materials,
  ],
};
