import { filterMatching } from '@/config/filter-match-labels';
import type { FilterTreeConfig } from '@/types/entity-filters';
import {
  guitarFilterFields,
  guitarFilterCategories,
} from '@/features/guitars/config/guitar-filters';
import { brandFilterFields } from '@/features/brands/config/brand-filters';
import { luthierFilterFields } from '@/features/luthiers/config/luthier-filters';
import { pickupFilterFields } from '@/features/pickups/config/pickup-filters';
import { stringSetFilterFields } from '@/features/string-sets/config/string-set-filters';
import { tunerMachineHeadFilterFields } from '@/features/tuner-machine-heads/config/tuner-machine-head-filters';

import { filterContexts } from './filter-contexts';

const brandDefaults = [{ field: 'brandId', identity: 'brandId' }];
const countryDefaults = [{ field: 'countryId' }];

export const searchFilters = {
  guitars: {
    root: {
      ...filterContexts.guitars,
      fields: guitarFilterFields,
      categories: guitarFilterCategories,
    },
    contexts: filterContexts,
    matching: filterMatching,
    defaults: [...brandDefaults, { field: 'luthierId', identity: 'luthierId' }],
  },
  guitarists: {
    root: filterContexts.guitarists,
    contexts: filterContexts,
    matching: filterMatching,
    defaults: countryDefaults,
  },
  brands: {
    root: { ...filterContexts.brands, fields: brandFilterFields },
    contexts: filterContexts,
    matching: filterMatching,
    defaults: countryDefaults,
  },
  luthiers: {
    root: { ...filterContexts.luthiers, fields: luthierFilterFields },
    contexts: filterContexts,
    matching: filterMatching,
    defaults: countryDefaults,
  },
  pickups: {
    root: { ...filterContexts.pickups, fields: pickupFilterFields },
    contexts: filterContexts,
    matching: filterMatching,
    defaults: brandDefaults,
  },
  stringSets: {
    root: { ...filterContexts.stringSets, fields: stringSetFilterFields },
    contexts: filterContexts,
    matching: filterMatching,
    defaults: brandDefaults,
  },
  tunerMachineHeads: {
    root: {
      ...filterContexts.tunerMachineHeads,
      fields: tunerMachineHeadFilterFields,
    },
    contexts: filterContexts,
    matching: filterMatching,
    defaults: brandDefaults,
  },
  tutorials: {
    root: filterContexts.tutorials,
    contexts: filterContexts,
    matching: filterMatching,
    defaults: [{ field: 'tagId' }],
  },
} satisfies Record<string, FilterTreeConfig>;
