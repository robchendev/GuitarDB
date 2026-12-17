import { cachedFilter } from '@/components/entities/filter-options';
import { MarkdownBody } from '@/components/markdown/markdown-body';
import type { EntityDefinition } from '@/types/entities';
import type { FilterField } from '@/types/entity-filters';
import { readableDate } from '@/utils/dates';

import { getTutorialQueryOptions } from '../api/get-tutorial';
import { useTutorials } from '../api/get-tutorials';
import { getTutorialRevisionQueryOptions } from '../api/get-revision';
import { getTutorialDiffQueryOptions } from '../api/get-revision-diff';
import { getTutorialHistoryQueryOptions } from '../api/get-revision-history';
import {
  tutorialTagsQueryOptions,
  selectableTutorialTags,
} from '../api/get-tags';
import type {
  Tutorial,
  TutorialRevision,
  TutorialDiff,
} from '../types/tutorial';

import { TutorialTags } from './tutorial-tags';
import { TutorialBodyDiff } from './tutorial-body-diff';

export const tutorialFieldLabels = {
  name: 'Title',
  description: 'Body',
  comment: 'Edit summary',
};
const tags = {
  key: 'tags',
  label: 'Tags',
  value: (record: { tags: Tutorial['tags'] }) => (
    <TutorialTags tags={record.tags} />
  ),
};
const dateFields: FilterField[] = ['createdAfter', 'createdBefore'].map(
  (key) => ({
    key,
    label: key === 'createdAfter' ? 'Created after' : 'Created before',
    valueType: 'date',
    Options: () => null,
  }),
);

export const tutorialDefinition: EntityDefinition<
  Tutorial,
  TutorialRevision,
  TutorialDiff
> = {
  label: 'Tutorial',
  plural: 'Tutorials',
  path: '/tutorials',
  fieldLabels: tutorialFieldLabels,
  omitDescription: true,
  showIds: false,
  showNameField: false,
  nameMaxLength: 200,
  get: getTutorialQueryOptions,
  revision: getTutorialRevisionQueryOptions,
  diff: getTutorialDiffQueryOptions,
  history: getTutorialHistoryQueryOptions,
  useDirectory: useTutorials,
  filterFields: [
    {
      ...cachedFilter(
        'tagId',
        'Tag',
        'id',
        tutorialTagsQueryOptions,
        selectableTutorialTags,
        true,
      ),
      showIds: false,
    },
    ...dateFields,
  ],
  entityId: (revision) => revision.tutorialId,
  revisionContent: (revision) => ({
    ...revision,
    baseRevisionId: revision.id,
    likeCount: 0,
    isLiked: false,
    isHidden: false,
  }),
  directoryFields: [
    tags,
    {
      key: 'createdAt',
      label: 'Created',
      value: (record) => readableDate(record.createdAt),
    },
    { key: 'likeCount', label: 'Likes', value: (record) => record.likeCount },
  ],
  detailFields: [
    {
      ...tags,
      value: (record) => <TutorialTags tags={record.tags} showGroups />,
    },
    {
      key: 'createdAt',
      label: 'Created',
      value: (record) => readableDate(record.createdAt),
    },
  ],
  renderContent: (record) => <MarkdownBody body={record.body} />,
  revisionFields: [
    {
      key: 'body',
      label: 'Body',
      value: (record) => <MarkdownBody body={record.body} />,
      compare: (before, after) => {
        const changes = diffWordsWithSpace(before.body, after.body);
        return {
          before: (
            <TutorialBodyDiff
              revision={before}
              changes={changes}
              newer={false}
            />
          ),
          after: <TutorialBodyDiff revision={after} changes={changes} newer />,
        };
      },
    },
    tags,
  ],
};
import { diffWordsWithSpace } from 'diff';
