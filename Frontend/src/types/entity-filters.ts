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
export type ScopedFilterCondition = {
  field: string;
  value: FilterGroup;
  comparison?: 'eq' | 'ne';
};
export type FilterCondition =
  | ScalarFilterCondition
  | SoundProfileCondition
  | ScopedFilterCondition;
export type FilterGroup = {
  operator: 'and' | 'or';
  items: (FilterCondition | FilterGroup)[];
  fieldset?: string;
  excluded?: boolean;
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
    | 'enumSet'
    | 'boolean'
    | 'soundProfile';
  values?: readonly { id: FilterValue; name: string }[];
  equalityOnly?: boolean;
  choiceOperator?: 'and' | 'or';
  pickerLabel?: string;
  showIds?: boolean;
  fixedChoices?: boolean;
  searchableChoices?: boolean;
  matchLabels?: {
    positive: string;
    negative: string;
    positiveDescription?: string;
    negativeDescription?: string;
  };
  comparisonDescriptions?: Partial<Record<FilterComparison, string>>;
  Options: ComponentType<FilterOptionsProps>;
};

export type FilterCategory = {
  key: string;
  label: string;
  items: readonly (FilterCategory | FilterField)[];
  fieldset: string;
};

export type FilterScope = {
  context: string;
  matchLabels: NonNullable<FilterField['matchLabels']>;
};
export type FilterFieldset = {
  label: string;
  matchLabels: NonNullable<FilterField['matchLabels']>;
  fields: readonly FilterField[];
  parts?: readonly string[];
};
export type FilterContext = {
  label: string;
  fields: readonly FilterField[];
  categories?: readonly (FilterCategory | FilterField)[];
  scopes: Readonly<Record<string, FilterScope>>;
  fieldsets: Readonly<Record<string, FilterFieldset>>;
};
export type FilterContexts = Readonly<Record<string, FilterContext>>;

export type FilterTreeConfig = {
  root: FilterContext;
  contexts: FilterContexts;
  matching: FilterMatchConfiguration;
  defaults?: readonly { field: string; identity?: string }[];
};

export type FilterMatchOption<T extends string = string> = {
  value: T;
  label: string;
  description: string;
  negated?: boolean;
};
export type FilterMatchConfiguration = {
  choices: readonly FilterMatchOption<'eq' | 'and' | 'ne'>[];
  comparisons: readonly FilterMatchOption<FilterComparison>[];
};

export type DirectorySearchParams = PageParams & {
  name: string;
  filters?: FilterGroup;
};
