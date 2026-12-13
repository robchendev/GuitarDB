import {
  countryFilter,
  relationshipFilter,
} from '@/components/entities/filter-options';
import type { EntityDefinition } from '@/types/entities';
import { lookupLabel } from '@/utils/lookup';

import { getGuitaristQueryOptions } from '../api/get-guitarist';
import { useGuitarists } from '../api/get-guitarists';
import { getGuitaristRevisionQueryOptions } from '../api/get-revision';
import { getGuitaristDiffQueryOptions } from '../api/get-revision-diff';
import { getGuitaristHistoryQueryOptions } from '../api/get-revision-history';
import { guitaristFieldLabels } from '../constants/field-labels';
import { genderName } from '../constants/genders';
import {
  guitaristSchema,
  type Guitarist,
  type GuitaristSummary,
} from '../types/guitarist';
import type { GuitaristDiff, GuitaristRevision } from '../types/revisions';

import { GuitaristLinkList } from './guitarist-link-list';
import { GuitaristExternalLinks } from './guitarist-external-links';

const country = {
  key: 'country',
  label: guitaristFieldLabels.country,
  value: (record: Pick<Guitarist, 'country'>) => lookupLabel(record.country),
};

const gender = {
  key: 'gender',
  label: guitaristFieldLabels.gender,
  value: (record: Pick<Guitarist, 'gender'>) => genderName(record.gender),
};

const externalLinks = [
  {
    key: 'websites',
    label: guitaristFieldLabels.websites,
    value: (record: Guitarist) =>
      record.websites.length ? (
        <GuitaristExternalLinks websites={record.websites} />
      ) : null,
    compare: (before: Guitarist, after: Guitarist) => ({
      before: before.websites.length ? (
        <GuitaristExternalLinks
          websites={before.websites}
          comparison={{ websites: after.websites, side: 'before' }}
        />
      ) : null,
      after: after.websites.length ? (
        <GuitaristExternalLinks
          websites={after.websites}
          comparison={{ websites: before.websites, side: 'after' }}
        />
      ) : null,
    }),
  },
  {
    key: 'platforms',
    label: guitaristFieldLabels.platforms,
    value: (record: Guitarist) =>
      record.platforms.length ? (
        <GuitaristExternalLinks platforms={record.platforms} />
      ) : null,
    compare: (before: Guitarist, after: Guitarist) => ({
      before: before.platforms.length ? (
        <GuitaristExternalLinks
          platforms={before.platforms}
          comparison={{ platforms: after.platforms, side: 'before' }}
        />
      ) : null,
      after: after.platforms.length ? (
        <GuitaristExternalLinks
          platforms={after.platforms}
          comparison={{ platforms: before.platforms, side: 'after' }}
        />
      ) : null,
    }),
  },
];

function linkedEntries(
  entries: (Guitarist['brands'][number] & { isPrimary?: boolean })[],
  path: string,
  label: string,
  change?: 'added' | 'removed',
) {
  return entries.length === 0 ? null : (
    <GuitaristLinkList
      entries={entries}
      path={path}
      label={label}
      change={change}
    />
  );
}

function compareEntries(
  before: (Guitarist['brands'][number] & { isPrimary?: boolean })[],
  after: (Guitarist['brands'][number] & { isPrimary?: boolean })[],
  path: string,
  label: string,
) {
  const oldById = new Map(before.map((entry) => [entry.id, entry]));
  const newById = new Map(after.map((entry) => [entry.id, entry]));
  return {
    before: linkedEntries(
      before.filter(
        (entry) =>
          !newById.has(entry.id) ||
          newById.get(entry.id)?.isPrimary !== entry.isPrimary ||
          newById.get(entry.id)?.startDate !== entry.startDate ||
          newById.get(entry.id)?.endDate !== entry.endDate,
      ),
      path,
      label,
      'removed',
    ),
    after: linkedEntries(
      after.filter(
        (entry) =>
          !oldById.has(entry.id) ||
          oldById.get(entry.id)?.isPrimary !== entry.isPrimary ||
          oldById.get(entry.id)?.startDate !== entry.startDate ||
          oldById.get(entry.id)?.endDate !== entry.endDate,
      ),
      path,
      label,
      'added',
    ),
  };
}

const relationships = [
  {
    key: 'guitars',
    label: guitaristFieldLabels.guitars,
    value: (record: Guitarist) =>
      linkedEntries(record.guitars, '/guitars', guitaristFieldLabels.guitars),
    compare: (before: Guitarist, after: Guitarist) =>
      compareEntries(
        before.guitars,
        after.guitars,
        '/guitars',
        guitaristFieldLabels.guitars,
      ),
  },
  {
    key: 'brands',
    label: guitaristFieldLabels.brands,
    value: (record: Guitarist) =>
      linkedEntries(record.brands, '/brands', guitaristFieldLabels.brands),
    compare: (before: Guitarist, after: Guitarist) =>
      compareEntries(
        before.brands,
        after.brands,
        '/brands',
        guitaristFieldLabels.brands,
      ),
  },
  {
    key: 'luthiers',
    label: guitaristFieldLabels.luthiers,
    value: (record: Guitarist) =>
      linkedEntries(
        record.luthiers,
        '/luthiers',
        guitaristFieldLabels.luthiers,
      ),
    compare: (before: Guitarist, after: Guitarist) =>
      compareEntries(
        before.luthiers,
        after.luthiers,
        '/luthiers',
        guitaristFieldLabels.luthiers,
      ),
  },
];

export const guitaristDefinition: EntityDefinition<
  Guitarist,
  GuitaristRevision,
  GuitaristDiff,
  GuitaristSummary
> = {
  label: 'Guitarist',
  plural: 'Guitarists',
  path: '/guitarists',
  fieldLabels: guitaristFieldLabels,
  get: getGuitaristQueryOptions,
  revision: getGuitaristRevisionQueryOptions,
  diff: getGuitaristDiffQueryOptions,
  history: getGuitaristHistoryQueryOptions,
  useDirectory: useGuitarists,
  filterFields: [
    countryFilter,
    relationshipFilter('guitarId', 'Linked guitar', 'guitars'),
    relationshipFilter('brandId', 'Affiliated brand', 'brands'),
    relationshipFilter('luthierId', 'Linked luthier', 'luthiers'),
  ],
  entityId: (revision) => revision.guitaristId,
  revisionContent: (revision) => guitaristSchema.parse(revision),
  directoryFields: [{ ...country, value: ({ country }) => country?.name }],
  detailFields: [country, gender],
  detailSections: [
    { title: 'Relationships', fields: relationships },
    { title: 'Links', fields: externalLinks },
  ],
  revisionFields: [country, gender, ...relationships, ...externalLinks],
};
