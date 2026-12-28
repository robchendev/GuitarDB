import { relationshipFilter } from '@/components/entities/filter-options';
import { countryFilter } from '@/config/country-filter';
import type { FilterField, FilterScope } from '@/types/entity-filters';
import { guitaristFieldLabels } from '../constants/field-labels';

export const guitaristFilterScopes: Record<string, FilterScope> = {
  guitarId: {
    context: 'guitars',
    matchLabels: {
      positive: 'Has a linked guitar that matches these filters.',
      negative: "Doesn't have a linked guitar that matches these filters.",
    },
  },
  brandId: {
    context: 'brands',
    matchLabels: {
      positive: 'Has an affiliated brand that matches these filters.',
      negative: "Doesn't have an affiliated brand that matches these filters.",
    },
  },
  luthierId: {
    context: 'luthiers',
    matchLabels: {
      positive: 'Has a linked luthier that matches these filters.',
      negative: "Doesn't have a linked luthier that matches these filters.",
    },
  },
};

export const guitaristFilterFields: FilterField[] = [
  { ...countryFilter, label: guitaristFieldLabels.country },
  relationshipFilter('guitarId', 'Linked guitar', 'guitars'),
  relationshipFilter('brandId', 'Affiliated brand', 'brands'),
  relationshipFilter('luthierId', 'Linked luthier', 'luthiers'),
];
