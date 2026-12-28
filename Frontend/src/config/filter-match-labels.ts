import type {
  FilterComparison,
  FilterField,
  FilterGroup,
} from '@/types/entity-filters';

export const filterComparisonLabels: Record<FilterComparison, string> = {
  eq: 'Is',
  ne: 'Is not',
  gt: '>',
  gte: '≥',
  lt: '<',
  lte: '≤',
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
  and: 'And',
  or: 'Or',
};
