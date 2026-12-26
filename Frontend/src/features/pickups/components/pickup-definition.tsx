import { Link } from 'react-router';

import {
  choiceFilter,
  relationshipFilter,
} from '@/components/entities/filter-options';
import type { EntityDefinition, EntityField } from '@/types/entities';
import {
  MAGNETIC_COIL_CONSTRUCTION_LABELS,
  PICKUP_POWER_REQUIREMENT_LABELS,
  PICKUP_SENSING_TECHNOLOGY_LABELS,
} from '@/types/pickup';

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
    key: 'sensingTechnologies',
    label: pickupFieldLabels.sensingTechnologies,
    value: ({ sensingTechnologies }) =>
      sensingTechnologies
        ?.map((technology) => PICKUP_SENSING_TECHNOLOGY_LABELS[technology])
        .join(' + '),
  },
  {
    key: 'magneticCoilConstruction',
    label: pickupFieldLabels.magneticCoilConstruction,
    value: ({ magneticCoilConstruction }) =>
      magneticCoilConstruction === null
        ? null
        : MAGNETIC_COIL_CONSTRUCTION_LABELS[magneticCoilConstruction],
  },
  {
    key: 'powerRequirement',
    label: pickupFieldLabels.powerRequirement,
    value: ({ powerRequirement }) =>
      powerRequirement === null
        ? null
        : PICKUP_POWER_REQUIREMENT_LABELS[powerRequirement],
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
  filterFields: [
    relationshipFilter('brandId', pickupFieldLabels.brand, 'brands', true),
    choiceFilter(
      'sensingTechnology',
      pickupFieldLabels.sensingTechnologies,
      PICKUP_SENSING_TECHNOLOGY_LABELS,
    ),
    choiceFilter(
      'magneticCoilConstruction',
      pickupFieldLabels.magneticCoilConstruction,
      MAGNETIC_COIL_CONSTRUCTION_LABELS,
    ),
    choiceFilter(
      'powerRequirement',
      pickupFieldLabels.powerRequirement,
      PICKUP_POWER_REQUIREMENT_LABELS,
    ),
  ],
  entityId: (revision) => revision.pickupId,
  revisionContent: (revision) => pickupSchema.parse(revision),
  directoryFields: fields,
  detailFields: fields,
  revisionFields: fields,
};
