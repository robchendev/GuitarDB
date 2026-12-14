import { Link } from 'react-router';

import type { EntityDefinition, EntityField } from '@/types/entities';

import { getPickupQueryOptions } from '../api/get-pickup';
import { usePickups } from '../api/get-pickups';
import { getPickupRevisionQueryOptions } from '../api/get-revision';
import { getPickupDiffQueryOptions } from '../api/get-revision-diff';
import { getPickupHistoryQueryOptions } from '../api/get-revision-history';
import {
  pickupFieldLabels,
  pickupSchema,
  type Pickup,
  type PickupDiff,
  type PickupRevision,
} from '../types/pickup';

const fields: EntityField<Pickup | PickupRevision>[] = [
  {
    key: 'brand',
    label: pickupFieldLabels.brand,
    value: ({ brand }) =>
      brand ? <Link to={`/brands/${brand.id}`}>{brand.name}</Link> : null,
  },
  {
    key: 'type',
    label: pickupFieldLabels.type,
    value: (pickup) => pickup.type,
  },
];

export const pickupDefinition: EntityDefinition<
  Pickup,
  PickupRevision,
  PickupDiff
> = {
  label: 'Pickup',
  plural: 'Pickups',
  path: '/pickups',
  fieldLabels: pickupFieldLabels,
  get: getPickupQueryOptions,
  revision: getPickupRevisionQueryOptions,
  diff: getPickupDiffQueryOptions,
  history: getPickupHistoryQueryOptions,
  useDirectory: usePickups,
  entityId: (revision) => revision.pickupId,
  revisionContent: (revision) => pickupSchema.parse(revision),
  directoryFields: fields,
  detailFields: fields,
  revisionFields: fields,
};
