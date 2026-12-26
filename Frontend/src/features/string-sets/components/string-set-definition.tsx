import { Link } from 'react-router';

import { relationshipFilter } from '@/components/entities/filter-options';
import type { EntityDefinition, EntityField } from '@/types/entities';

import { getStringSetDiffQueryOptions } from '../api/get-revision-diff';
import { getStringSetHistoryQueryOptions } from '../api/get-revision-history';
import { getStringSetRevisionQueryOptions } from '../api/get-revision';
import { getStringSetQueryOptions } from '../api/get-string-set';
import { useStringSets } from '../api/get-string-sets';
import {
  stringSetFieldLabels,
  stringSetSchema,
  type StringSet,
  type StringSetDiff,
  type StringSetRevision,
} from '../types/string-set';

const fields: EntityField<StringSet | StringSetRevision>[] = [
  {
    key: 'brand',
    label: stringSetFieldLabels.brand,
    value: ({ brand }) =>
      brand ? <Link to={`/brands/${brand.id}`}>{brand.name}</Link> : null,
  },
  {
    key: 'wrapMaterial',
    label: stringSetFieldLabels.wrapMaterial,
    value: (set) => set.wrapMaterial,
  },
  {
    key: 'gauge',
    label: stringSetFieldLabels.gauge,
    value: (set) => set.gauge,
  },
];

export const stringSetDefinition: EntityDefinition<
  StringSet,
  StringSetRevision,
  StringSetDiff
> = {
  label: 'String set',
  plural: 'String sets',
  path: '/string-sets',
  fieldLabels: stringSetFieldLabels,
  get: getStringSetQueryOptions,
  revision: getStringSetRevisionQueryOptions,
  diff: getStringSetDiffQueryOptions,
  history: getStringSetHistoryQueryOptions,
  useDirectory: useStringSets,
  filterFields: [
    relationshipFilter('brandId', stringSetFieldLabels.brand, 'brands', true),
  ],
  entityId: (revision) => revision.stringSetId,
  revisionContent: (revision) => stringSetSchema.parse(revision),
  directoryFields: fields,
  detailFields: fields,
  revisionFields: fields,
};
