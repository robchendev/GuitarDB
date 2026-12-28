import { relationshipFilter } from '@/components/entities/filter-options';
import type { FilterField } from '@/types/entity-filters';
import { booleanFilterMatchLabels } from '@/config/filter-match-labels';

export const tunerMachineHeadFilterScopes = {
  brandId: { context: 'brands', matchLabels: booleanFilterMatchLabels },
};

export const tunerMachineHeadFilterFields: FilterField[] = [
  relationshipFilter('brandId', 'Brand', 'brands', true),
];
