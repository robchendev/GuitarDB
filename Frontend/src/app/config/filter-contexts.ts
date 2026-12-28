import { relationshipFilter } from '@/components/entities/filter-options';
import type { FilterContexts, FilterField } from '@/types/entity-filters';
import {
  guitarFilterFields,
  guitarFilterCategories,
  guitarFilterScopes,
  guitarFilterFieldsets,
} from '@/features/guitars/config/guitar-filters';
import {
  guitaristFilterFields,
  guitaristFilterScopes,
} from '@/features/guitarists/config/guitarist-filters';
import { brandFilterFields } from '@/features/brands/config/brand-filters';
import { luthierFilterFields } from '@/features/luthiers/config/luthier-filters';
import {
  pickupFilterFields,
  pickupFilterScopes,
} from '@/features/pickups/config/pickup-filters';
import {
  stringSetFilterFields,
  stringSetFilterScopes,
} from '@/features/string-sets/config/string-set-filters';
import {
  tunerMachineHeadFilterFields,
  tunerMachineHeadFilterScopes,
} from '@/features/tuner-machine-heads/config/tuner-machine-head-filters';
import { tutorialFilterFields } from '@/features/tutorials/config/tutorial-filters';

function productIdentity(key: string): FilterField {
  const field = guitarFilterFields.find((field) => field.key === key);
  if (!field) throw new Error('Missing product identity filter.');
  return { ...field, label: 'Name', quick: false };
}
const guitarIdentity = relationshipFilter('guitarId', 'Name', 'guitars');
const brandIdentity = relationshipFilter('brandId', 'Name', 'brands');
const luthierIdentity = relationshipFilter('luthierId', 'Name', 'luthiers');

export const filterContexts = {
  guitars: {
    label: 'guitars',
    fields: [guitarIdentity, ...guitarFilterFields],
    categories: [guitarIdentity, ...guitarFilterCategories],
    scopes: guitarFilterScopes,
    fieldsets: guitarFilterFieldsets,
  },
  guitarists: {
    label: 'guitarists',
    fields: guitaristFilterFields,
    scopes: guitaristFilterScopes,
    fieldsets: {},
  },
  brands: {
    label: 'brands',
    fields: [brandIdentity, ...brandFilterFields],
    scopes: {},
    fieldsets: {},
  },
  luthiers: {
    label: 'luthiers',
    fields: [luthierIdentity, ...luthierFilterFields],
    scopes: {},
    fieldsets: {},
  },
  pickups: {
    label: 'pickups',
    fields: [productIdentity('pickupId'), ...pickupFilterFields],
    scopes: pickupFilterScopes,
    fieldsets: {},
  },
  stringSets: {
    label: 'string sets',
    fields: [productIdentity('stringSetId'), ...stringSetFilterFields],
    scopes: stringSetFilterScopes,
    fieldsets: {},
  },
  tunerMachineHeads: {
    label: 'tuner machine heads',
    fields: [
      productIdentity('tunerMachineHeadId'),
      ...tunerMachineHeadFilterFields,
    ],
    scopes: tunerMachineHeadFilterScopes,
    fieldsets: {},
  },
  tutorials: {
    label: 'tutorials',
    fields: tutorialFilterFields,
    scopes: {},
    fieldsets: {},
  },
  pickupMounts: {
    label: 'pickups',
    fields: guitarFilterFields
      .filter(({ key }) =>
        [
          'pickupId',
          'pickupPosition',
          'pickupBrandId',
          'pickupSensingTechnology',
          'pickupMagneticCoilConstruction',
          'pickupPowerRequirement',
        ].includes(key),
      )
      .map((field) =>
        field.key === 'pickupId'
          ? { ...field, label: 'Name', quick: false }
          : field,
      ),
    scopes: { pickupBrandId: guitarFilterScopes.pickupBrandId! },
    fieldsets: {},
  },
} satisfies FilterContexts;
