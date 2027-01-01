import { cachedFilter } from '@/components/entities/filter-options';
import {
  tutorialTagsQueryOptions,
  selectableTutorialTags,
} from '../api/get-tags';
import type { FilterField } from '@/types/entity-filters';

const dateFields: FilterField[] = ['createdAfter', 'createdBefore'].map(
  (key) => ({
    key,
    label: key === 'createdAfter' ? 'Created after' : 'Created before',
    valueType: 'date',
    comparisonDescriptions: {
      eq: key === 'createdAfter' ? 'On or after' : 'On or before',
    },
    Options: () => null,
  }),
);

export const tutorialFilterFields: FilterField[] = [
  {
    ...cachedFilter(
      'tagId',
      'Tag',
      'id',
      tutorialTagsQueryOptions,
      selectableTutorialTags,
    ),
    showIds: false,
    searchableChoices: false,
    equalityOnly: true,
    choiceOperator: 'and',
  },
  ...dateFields,
];
