import { Link } from 'react-router';

import { countryFilter } from '@/components/entities/filter-options';
import { websitesField } from '@/components/entities/websites-field';
import { guitarsByMakerPath } from '@/config/paths';
import type { EntityDefinition } from '@/types/entities';
import { lookupLabel } from '@/utils/lookup';

import { getBrandQueryOptions } from '../api/get-brand';
import { useBrands } from '../api/get-brands';
import { getBrandRevisionQueryOptions } from '../api/get-revision';
import { getBrandDiffQueryOptions } from '../api/get-revision-diff';
import { getBrandHistoryQueryOptions } from '../api/get-revision-history';
import { brandFieldLabels } from '../constants/field-labels';
import { brandSchema, type Brand } from '../types/brand';
import type { BrandDiff, BrandRevision } from '../types/revisions';

const country = {
  key: 'country',
  label: brandFieldLabels.country,
  value: (record: Pick<Brand, 'country'>) => lookupLabel(record.country),
};

const websites = websitesField<Brand>(brandFieldLabels.websites);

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
  filterFields: [countryFilter],
  entityId: (revision) => revision.brandId,
  revisionContent: (revision) => brandSchema.parse(revision),
  directoryFields: [{ ...country, value: ({ country }) => country?.name }],
  detailFields: [
    country,
    {
      key: 'guitars',
      label: 'Guitars',
      visible: ({ hasGuitars }) => hasGuitars,
      value: ({ id }) => (
        <Link to={guitarsByMakerPath('brandId', id)}>
          Guitars by this maker
        </Link>
      ),
    },
    websites,
  ],
  revisionFields: [country, websites],
};
