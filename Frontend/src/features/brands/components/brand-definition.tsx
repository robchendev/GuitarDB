import type { EntityDefinition } from '@/types/entities';

import { getBrandQueryOptions } from '../api/get-brand';
import { useBrands } from '../api/get-brands';
import { getBrandRevisionQueryOptions } from '../api/get-revision';
import { getBrandDiffQueryOptions } from '../api/get-revision-diff';
import { getBrandHistoryQueryOptions } from '../api/get-revision-history';
import { brandFieldLabels } from '../constants/field-labels';
import type { Brand } from '../types/brand';
import type { BrandDiff, BrandRevision } from '../types/revisions';

const country = {
  key: 'country',
  label: brandFieldLabels.country,
  value: (record: Pick<Brand, 'country'>) => record.country?.name,
};

export const brandDefinition: EntityDefinition<
  Brand,
  BrandRevision,
  BrandDiff
> = {
  label: 'Brand',
  plural: 'Brands',
  path: '/brands',
  fieldLabels: brandFieldLabels,
  get: getBrandQueryOptions,
  revision: getBrandRevisionQueryOptions,
  diff: getBrandDiffQueryOptions,
  history: getBrandHistoryQueryOptions,
  useDirectory: useBrands,
  entityId: (revision) => revision.brandId,
  directoryFields: [country],
  detailFields: [country],
  revisionFields: [country],
};
