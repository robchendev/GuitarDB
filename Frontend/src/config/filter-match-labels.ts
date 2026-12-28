import type {
  FilterComparison,
  FilterField,
  FilterGroup,
  FilterMatchConfiguration,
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
  comparisons: [
    { value: 'eq', label: filterComparisonLabels.eq, description: '' },
    {
      value: 'ne',
      label: filterComparisonLabels.ne,
      description: '',
      negated: true,
    },
    ...(['gt', 'gte', 'lt', 'lte'] as const).map((value) => ({
      value,
      label: filterComparisonLabels[value],
      description: '',
    })),
  ],
} satisfies FilterMatchConfiguration;
