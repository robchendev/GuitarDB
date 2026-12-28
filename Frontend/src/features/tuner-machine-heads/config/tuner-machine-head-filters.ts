import { relationshipFilter } from '@/components/entities/filter-options';
import type { FilterField } from '@/types/entity-filters';

export const tunerMachineHeadFilterScopes = {
  brandId: {
    context: 'brands',
    matchLabels: {
      positive: 'Has a brand that matches these filters.',
      negative: "Doesn't have a brand that matches these filters.",
    },
  },
};

export const tunerMachineHeadFilterFields: FilterField[] = [
  relationshipFilter('brandId', 'Brand', 'brands', true),
];
