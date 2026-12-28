import type { ComponentType, ReactNode } from 'react';

import type { PageParams } from './pagination';
import type { SoundProfileCondition } from '@/lib/sound-profile/filter';

export type FilterValue = number | string | boolean;
export type FilterComparison = 'eq' | 'ne' | 'gt' | 'gte' | 'lt' | 'lte';
export type ScalarFilterCondition = {
  field: string;
  value: FilterValue;
  comparison?: FilterComparison;
};
export type FilterCondition = ScalarFilterCondition | SoundProfileCondition;
export type FilterGroup = {
  operator: 'and' | 'or';
  items: (FilterCondition | FilterGroup)[];
};

export type FilterOption = {
  id: number | string;
  name: string;
  brand?: string | null | undefined;
  group?: string;
};
export type FilterOptionState = {
  results: FilterOption[] | undefined;
  name: string | undefined;
  pending: boolean;
  error: Error | null;
  selectedError: Error | null;
  selectedResolved: boolean;
  refresh?: () => void;
  retry?: () => void;
};
export type FilterOptionsProps = {
  open: boolean;
  query: string | null;
  value: FilterValue | null;
  children: (state: FilterOptionState) => ReactNode;
};

export type FilterField = {
  key: string;
  label: string;
  valueType:
    | 'id'
    | 'country'
    | 'date'
    | 'number'
    | 'integer'
    | 'enum'
    | 'boolean'
    | 'soundProfile';
  values?: readonly { id: FilterValue; name: string }[];
  equalityOnly?: boolean;
  pickerLabel?: string;
  showIds?: boolean;
  quick?: boolean;
  fixedChoices?: boolean;
  searchableChoices?: boolean;
  matchLabels?: { positive: string; negative: string };
  Options: ComponentType<FilterOptionsProps>;
};

export type FilterCategory = {
  key: string;
  label: string;
  items: readonly (FilterCategory | FilterField)[];
};

export type DirectorySearchParams = PageParams & {
  name: string;
  filters?: FilterGroup;
};
