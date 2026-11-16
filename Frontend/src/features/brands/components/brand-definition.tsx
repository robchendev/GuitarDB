import type { EntityDefinition } from '@/types/entities';

import { getBrandQueryOptions } from '../api/get-brand';
import { useBrands } from '../api/get-brands';
import { getBrandRevisionQueryOptions } from '../api/get-revision';
import { getBrandDiffQueryOptions } from '../api/get-revision-diff';
import { getBrandHistoryQueryOptions } from '../api/get-revision-history';
import type { Brand } from '../types/brand';
import type { BrandDiff, BrandRevision } from '../types/revisions';

const name = {
  key: 'name',
  label: 'Name',
  value: (record: { name: string }) => record.name,
};
const country = {
  key: 'country',
  label: 'Country',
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
  get: getBrandQueryOptions,
  revision: getBrandRevisionQueryOptions,
  diff: getBrandDiffQueryOptions,
  history: getBrandHistoryQueryOptions,
  useDirectory: useBrands,
  entityId: (revision) => revision.brandId,
  directoryFields: [country],
  detailFields: [name, country],
  revisionFields: [
    name,
    {
      key: 'description',
      label: 'Description',
      value: (record) => record.description,
      multiline: true,
    },
    country,
  ],
  content: (record) => {
    const paragraphs =
      record.description?.split('\n').filter((paragraph) => paragraph.trim()) ??
      [];
    return (
      <>
        <h2>Description</h2>
        {paragraphs.length ? (
          paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)
        ) : (
          <p>{'\u2014'}</p>
        )}
      </>
    );
  },
};
