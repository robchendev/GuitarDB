import { relationshipFilter } from '@/components/entities/filter-options';
import { stringSetFieldLabels } from '../types/string-set';
import type { FilterField } from '@/types/entity-filters';

export const stringSetFilterScopes = {
  brandId: {
    context: 'brands',
    matchLabels: {
      positive: 'Has a brand that matches these filters.',
      negative: "Doesn't have a brand that matches these filters.",
    },
  },
};

export const stringSetFilterFields: FilterField[] = [
  relationshipFilter('brandId', stringSetFieldLabels.brand, 'brands', true),
];
