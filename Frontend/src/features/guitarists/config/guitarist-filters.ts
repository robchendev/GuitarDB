import { relationshipFilter } from '@/components/entities/filter-options';
import { countryFilter } from '@/config/country-filter';
import { booleanFilterMatchLabels } from '@/config/filter-match-labels';
import type { FilterField, FilterScope } from '@/types/entity-filters';

export const guitaristFilterScopes: Record<string, FilterScope> = {
  guitarId: { context: 'guitars', matchLabels: booleanFilterMatchLabels },
  brandId: { context: 'brands', matchLabels: booleanFilterMatchLabels },
  luthierId: { context: 'luthiers', matchLabels: booleanFilterMatchLabels },
};

export const guitaristFilterFields: FilterField[] = [
  countryFilter,
  relationshipFilter('guitarId', 'Linked guitar', 'guitars'),
  relationshipFilter('brandId', 'Affiliated brand', 'brands'),
  relationshipFilter('luthierId', 'Linked luthier', 'luthiers'),
];
