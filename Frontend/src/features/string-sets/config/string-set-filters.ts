import { relationshipFilter } from '@/components/entities/filter-options';
import { stringSetFieldLabels } from '../types/string-set';
import type { FilterField } from '@/types/entity-filters';

export const stringSetFilterFields: FilterField[] = [
  relationshipFilter('brandId', stringSetFieldLabels.brand, 'brands', true),
];
