import { relationshipFilter } from '@/components/entities/filter-options';
import type { FilterField } from '@/types/entity-filters';

export const tunerMachineHeadFilterFields: FilterField[] = [
  relationshipFilter('brandId', 'Brand', 'brands', true),
];
