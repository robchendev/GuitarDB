import type { EntityDefinition } from '@/types/entities';

import { getGuitarQueryOptions } from '../api/get-guitar';
import { useGuitars } from '../api/get-guitars';
import { getGuitarRevisionQueryOptions } from '../api/get-revision';
import { getGuitarDiffQueryOptions } from '../api/get-revision-diff';
import { getGuitarHistoryQueryOptions } from '../api/get-revision-history';
import type { Guitar } from '../types/guitar';
import type { GuitarDiff, GuitarRevision } from '../types/revisions';

const name = {
  key: 'name',
  label: 'Name',
  value: (record: { name: string }) => record.name,
};
const luthier = {
  key: 'luthier',
  label: 'Luthier',
  value: (record: Pick<Guitar, 'luthier'>) => record.luthier?.name,
};

export const guitarDefinition: EntityDefinition<
  Guitar,
  GuitarRevision,
  GuitarDiff
> = {
  label: 'Guitar',
  plural: 'Guitars',
  path: '/guitars',
  get: getGuitarQueryOptions,
  revision: getGuitarRevisionQueryOptions,
  diff: getGuitarDiffQueryOptions,
  history: getGuitarHistoryQueryOptions,
  useDirectory: useGuitars,
  entityId: (revision) => revision.guitarId,
  directoryFields: [
    { key: 'brand', label: 'Brand', value: (record) => record.brand?.name },
    luthier,
  ],
  detailFields: [name, luthier],
  revisionFields: [
    name,
    {
      key: 'description',
      label: 'Description',
      value: (record) => record.description,
      multiline: true,
    },
    luthier,
    {
      key: 'country',
      label: 'Country',
      value: (record) => record.country?.name,
    },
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
