import { Link } from 'react-router';

import { countryFilter } from '@/components/entities/filter-options';
import { websitesField } from '@/components/entities/websites-field';
import { guitarsByMakerPath } from '@/config/paths';
import type { EntityDefinition } from '@/types/entities';
import { lookupLabel } from '@/utils/lookup';

import { getLuthierQueryOptions } from '../api/get-luthier';
import { useLuthiers } from '../api/get-luthiers';
import { getLuthierRevisionQueryOptions } from '../api/get-revision';
import { getLuthierDiffQueryOptions } from '../api/get-revision-diff';
import { getLuthierHistoryQueryOptions } from '../api/get-revision-history';
import { luthierFieldLabels } from '../constants/field-labels';
import { luthierSchema, type Luthier } from '../types/luthier';
import type { LuthierDiff, LuthierRevision } from '../types/revisions';

const country = {
  key: 'country',
  label: luthierFieldLabels.country,
  value: (record: Pick<Luthier, 'country'>) => lookupLabel(record.country),
};

const websites = websitesField<Luthier>(luthierFieldLabels.websites);

export const luthierDefinition: EntityDefinition<
  Luthier,
  LuthierRevision,
  LuthierDiff
> = {
  label: 'Luthier',
  plural: 'Luthiers',
  path: '/luthiers',
  fieldLabels: luthierFieldLabels,
  get: getLuthierQueryOptions,
  revision: getLuthierRevisionQueryOptions,
  diff: getLuthierDiffQueryOptions,
  history: getLuthierHistoryQueryOptions,
  useDirectory: useLuthiers,
  filterFields: [countryFilter],
  entityId: (revision) => revision.luthierId,
  revisionContent: (revision) => luthierSchema.parse(revision),
  directoryFields: [{ ...country, value: ({ country }) => country?.name }],
  detailFields: [
    country,
    {
      key: 'guitars',
      label: 'Guitars',
      value: ({ id }) => (
        <Link to={guitarsByMakerPath('luthierId', id)}>
          Guitars by this maker
        </Link>
      ),
    },
    websites,
  ],
  revisionFields: [country, websites],
};
