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
  type MaterialResource,
} from '../types/material';

function definition(
  resource: MaterialResource,
): EntityDefinition<Material, MaterialRevision, MaterialDiff> {
  return {
    label: resource === 'materials' ? 'Material' : 'Construction / Grade',
    plural: resource === 'materials' ? 'Materials' : 'Construction / Grade',
    path: `/${resource}`,
    readOnly: true,
    fieldLabels: revisionFieldLabels,
    get: (id) => getMaterialQueryOptions(resource, id),
    revision: (id) => getMaterialRevisionQueryOptions(resource, id),
    diff: (id, first, second) =>
      getMaterialDiffQueryOptions(resource, id, first, second),
    history: (id, params) =>
      getMaterialHistoryQueryOptions(resource, id, params),
    useDirectory: (params, enabled, retain) =>
      useMaterials(resource, params, enabled, retain),
    entityId: (revision) => revision.entryId,
    revisionContent: (revision) => materialSchema.parse(revision),
    directoryFields: [],
    detailFields: [],
    revisionFields: [],
  };
}

export const materialDefinitions = {
  materials: definition('materials'),
  'material-construction-grades': definition('material-construction-grades'),
};
