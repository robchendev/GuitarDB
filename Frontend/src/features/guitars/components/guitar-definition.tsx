import { Link } from 'react-router';

import type { EntityDefinition } from '@/types/entities';

import { getGuitarQueryOptions } from '../api/get-guitar';
import { useGuitars } from '../api/get-guitars';
import { getGuitarRevisionQueryOptions } from '../api/get-revision';
import { getGuitarDiffQueryOptions } from '../api/get-revision-diff';
import { getGuitarHistoryQueryOptions } from '../api/get-revision-history';
import { guitarFieldLabels } from '../constants/field-labels';
import type { Guitar } from '../types/guitar';
import type { GuitarDiff, GuitarRevision } from '../types/revisions';

const brand = {
  key: 'brand',
  label: guitarFieldLabels.brand,
  value: (record: Pick<Guitar, 'brand'>) =>
    record.brand ? (
      <Link to={`/brands/${record.brand.id}`}>{record.brand.name}</Link>
    ) : null,
};
const luthier = {
  key: 'luthier',
  label: guitarFieldLabels.luthier,
  value: (record: Pick<Guitar, 'luthier'>) =>
    record.luthier ? (
      <Link to={`/luthiers/${record.luthier.id}`}>{record.luthier.name}</Link>
    ) : null,
};
const country = {
  key: 'country',
  label: guitarFieldLabels.country,
  value: (record: Pick<Guitar, 'country'>) => record.country?.name,
};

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
  entityId: (revision) => revision.guitarId,
  directoryFields: [brand, luthier, country],
  detailFields: [brand, luthier, country],
  revisionFields: [
    {
      ...brand,
      value: (record) => record.brand?.name,
    },
    {
      ...luthier,
      value: (record) => record.luthier?.name,
    },
    country,
  ],
};
