import type { EntityDefinition } from '@/types/entities';

import { getLuthierQueryOptions } from '../api/get-luthier';
import { useLuthiers } from '../api/get-luthiers';
import { getLuthierRevisionQueryOptions } from '../api/get-revision';
import { getLuthierDiffQueryOptions } from '../api/get-revision-diff';
import { getLuthierHistoryQueryOptions } from '../api/get-revision-history';
import type { Luthier } from '../types/luthier';
import type { LuthierDiff, LuthierRevision } from '../types/revisions';

const name = {
  key: 'name',
  label: 'Name',
  value: (record: { name: string }) => record.name,
};
const country = {
  key: 'country',
  label: 'Country of Nationality',
  value: (record: Pick<Luthier, 'country'>) => record.country?.name,
};

export const luthierDefinition: EntityDefinition<
  Luthier,
  LuthierRevision,
  LuthierDiff
> = {
  label: 'Luthier',
  plural: 'Luthiers',
  path: '/luthiers',
  get: getLuthierQueryOptions,
  revision: getLuthierRevisionQueryOptions,
  diff: getLuthierDiffQueryOptions,
  history: getLuthierHistoryQueryOptions,
  useDirectory: useLuthiers,
  entityId: (revision) => revision.luthierId,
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
