import { relationshipFilter } from '@/components/entities/filter-options';
import { countryFilter } from '@/config/country-filter';
import type { FilterField } from '@/types/entity-filters';

export const guitaristFilterFields: FilterField[] = [
  countryFilter,
  relationshipFilter('guitarId', 'Linked guitar', 'guitars'),
  relationshipFilter('brandId', 'Affiliated brand', 'brands'),
  relationshipFilter('luthierId', 'Linked luthier', 'luthiers'),
];
