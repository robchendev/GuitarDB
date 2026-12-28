import { tunerMachineHeadFilterFields } from '../config/tuner-machine-head-filters';
import { Link } from 'react-router';

import type { EntityDefinition, EntityField } from '@/types/entities';

import { getTunerMachineHeadRevisionQueryOptions } from '../api/get-revision';
import { getTunerMachineHeadDiffQueryOptions } from '../api/get-revision-diff';
import { getTunerMachineHeadHistoryQueryOptions } from '../api/get-revision-history';
import { getTunerMachineHeadQueryOptions } from '../api/get-tuner-machine-head';
import { useTunerMachineHeads } from '../api/get-tuner-machine-heads';
import {
  tunerMachineHeadFieldLabels,
  tunerMachineHeadSchema,
  type TunerMachineHead,
  type TunerMachineHeadDiff,
  type TunerMachineHeadRevision,
} from '../types/tuner-machine-head';

const fields: EntityField<TunerMachineHead | TunerMachineHeadRevision>[] = [
  {
    key: 'brand',
    label: tunerMachineHeadFieldLabels.brand,
    value: ({ brand }) =>
      brand ? <Link to={`/brands/${brand.id}`}>{brand.name}</Link> : null,
  },
];

export const tunerMachineHeadDefinition: EntityDefinition<
  TunerMachineHead,
  TunerMachineHeadRevision,
  TunerMachineHeadDiff
> = {
  label: 'Tuner machine head',
  plural: 'Tuner machine heads',
  path: '/tuner-machine-heads',
  fieldLabels: tunerMachineHeadFieldLabels,
  get: getTunerMachineHeadQueryOptions,
  revision: getTunerMachineHeadRevisionQueryOptions,
  diff: getTunerMachineHeadDiffQueryOptions,
  history: getTunerMachineHeadHistoryQueryOptions,
  useDirectory: useTunerMachineHeads,
  filterFields: tunerMachineHeadFilterFields,
  entityId: (revision) => revision.tunerMachineHeadId,
  revisionContent: (revision) => tunerMachineHeadSchema.parse(revision),
  directoryFields: fields,
  detailFields: fields,
  revisionFields: fields,
};
