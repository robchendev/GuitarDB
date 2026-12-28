import {
  choiceFilter,
  relationshipFilter,
} from '@/components/entities/filter-options';
import {
  MAGNETIC_COIL_CONSTRUCTION_LABELS,
  PICKUP_POWER_REQUIREMENT_LABELS,
  PICKUP_SENSING_TECHNOLOGY_LABELS,
} from '@/types/pickup';
import { pickupFieldLabels } from '../types/pickup';
import type { FilterField } from '@/types/entity-filters';

export const pickupFilterScopes = {
  brandId: {
    context: 'brands',
    matchLabels: {
      positive: 'Has a brand that matches these filters.',
      negative: "Doesn't have a brand that matches these filters.",
    },
  },
};

export const pickupFilterFields: FilterField[] = [
  relationshipFilter('brandId', pickupFieldLabels.brand, 'brands', true),
  choiceFilter(
    'sensingTechnology',
    pickupFieldLabels.sensingTechnologies,
    PICKUP_SENSING_TECHNOLOGY_LABELS,
    'enumSet',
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
];
