import { countryFilter } from '@/config/country-filter';
import type { FilterField } from '@/types/entity-filters';
import { luthierFieldLabels } from '../constants/field-labels';

export const luthierFilterFields: FilterField[] = [
  { ...countryFilter, label: luthierFieldLabels.country },
];
