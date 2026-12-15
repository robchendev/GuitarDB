import { revisionFieldLabels } from '@/constants/revision-field-labels';
import type { EntityDefinition } from '@/types/entities';

import { getMaterialQueryOptions } from '../api/get-material';
import { useMaterials } from '../api/get-materials';
import { getMaterialRevisionQueryOptions } from '../api/get-revision';
import { getMaterialDiffQueryOptions } from '../api/get-revision-diff';
import { getMaterialHistoryQueryOptions } from '../api/get-revision-history';
import {
  materialSchema,
  type Material,
  type MaterialDiff,
  type MaterialRevision,
} from '../types/material';

export const materialDefinition: EntityDefinition<
  Material,
  MaterialRevision,
  MaterialDiff
> = {
  label: 'Material',
  plural: 'Materials',
  path: '/materials',
  fieldLabels: revisionFieldLabels,
  get: getMaterialQueryOptions,
  revision: getMaterialRevisionQueryOptions,
  diff: getMaterialDiffQueryOptions,
  history: getMaterialHistoryQueryOptions,
  useDirectory: useMaterials,
  entityId: (revision) => revision.materialId,
  revisionContent: (revision) => materialSchema.parse(revision),
  directoryFields: [],
  detailFields: [],
  revisionFields: [],
};
