import { cachedFilter } from '@/components/entities/filter-options';
import { MarkdownBody } from '@/components/markdown/markdown-body';
import { MarkdownViewer } from '@/components/markdown/markdown-viewer';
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
import { TutorialLinks } from './tutorial-links';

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
const prerequisites = {
  key: 'prerequisites',
  label: 'Prerequisites',
  value: (record: { prerequisites: Tutorial['prerequisites'] }) => (
    <TutorialLinks tutorials={record.prerequisites} />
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
      equalityOnly: true,
    },
    ...dateFields,
  ],
  entityId: (revision) => revision.tutorialId,
  revisionContent: (revision) => ({
    ...revision,
    baseRevisionId: revision.id,
    likeCount: 0,
    isLiked: false,
    continueLearning: [],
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
    { ...prerequisites, label: 'Required' },
    {
      key: 'continueLearning',
      label: 'Continue learning',
      value: (record) => <TutorialLinks tutorials={record.continueLearning} />,
    },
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
      value: (record) => <MarkdownViewer body={record.body} />,
      compare: (before, after) => {
        const changes = diffWordsWithSpace(before.body, after.body, {
          maxEditLength: 256,
        }) ?? [
          { value: before.body, removed: true, added: false },
          { value: after.body, removed: false, added: true },
        ];
        return {
          before: <TutorialBodyDiff changes={changes} newer={false} />,
          after: <TutorialBodyDiff changes={changes} newer />,
        };
      },
    },
    tags,
    prerequisites,
  ],
};
import { diffWordsWithSpace } from 'diff';
