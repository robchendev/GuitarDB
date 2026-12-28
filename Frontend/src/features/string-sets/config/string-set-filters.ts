import { relationshipFilter } from '@/components/entities/filter-options';
import { stringSetFieldLabels } from '../types/string-set';
import type { FilterField } from '@/types/entity-filters';
import { booleanFilterMatchLabels } from '@/config/filter-match-labels';

export const stringSetFilterScopes = {
  brandId: { context: 'brands', matchLabels: booleanFilterMatchLabels },
};

export const stringSetFilterFields: FilterField[] = [
  relationshipFilter('brandId', stringSetFieldLabels.brand, 'brands', true),
];
