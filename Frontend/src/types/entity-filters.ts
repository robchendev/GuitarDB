import type { ComponentType, ReactNode } from 'react';

import type { PageParams } from './pagination';

export type FilterValue = number | string | boolean | null;
export type FilterComparison =
  | 'eq'
  | 'ne'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'isNull'
  | 'isNotNull';
export type FilterCondition = {
  field: string;
  value: FilterValue;
  comparison?: FilterComparison;
};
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
    | 'boolean';
  values?: readonly { id: FilterValue; name: string }[];
  equalityOnly?: boolean;
  pickerLabel?: string;
  showIds?: boolean;
  quick?: boolean;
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
