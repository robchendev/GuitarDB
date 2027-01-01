import type {
  FilterComparison,
  FilterField,
  FilterGroup,
  FilterMatchConfiguration,
} from '@/types/entity-filters';

export const filterComparisonLabels: Record<FilterComparison, string> = {
  eq: '=',
  ne: '≠',
  gt: '>',
  gte: '≥',
  lt: '<',
  lte: '≤',
};

export const filterComparisonDescriptions: Record<FilterComparison, string> = {
  eq: 'Equal to',
  ne: 'Not equal to',
  gt: 'Greater than',
  gte: 'Greater than or equal to',
  lt: 'Less than',
  lte: 'Less than or equal to',
};

export const booleanFilterMatchLabels: NonNullable<FilterField['matchLabels']> =
  {
    positive: 'Has',
    negative: "Doesn't have",
  };

export const filterChoiceMatchLabels = {
  positive: 'OR',
  negative: 'NOT OR',
};

export const filterGroupLabels: Record<FilterGroup['operator'], string> = {
  and: 'AND',
  or: 'OR',
};

export const filterMatching = {
  choices: [
    { value: 'eq', label: 'OR', description: 'Matches any selected value' },
    { value: 'and', label: 'AND', description: 'Matches all selected values' },
    {
      value: 'ne',
      label: 'OR',
      negated: true,
      description: 'Does not match any selected value',
    },
  ],
  comparisons: (['eq', 'ne', 'gt', 'gte', 'lt', 'lte'] as const).map(
    (value) => ({
      value,
      label: filterComparisonLabels[value],
      description: filterComparisonDescriptions[value],
    }),
  ),
} satisfies FilterMatchConfiguration;
