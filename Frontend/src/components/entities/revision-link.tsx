import { Link } from 'react-router';

import {
  brandRevisionPath,
  guitaristRevisionPath,
  luthierRevisionPath,
  materialRevisionPath,
  pickupRevisionPath,
  revisionPath,
  stringSetRevisionPath,
  tunerMachineHeadRevisionPath,
} from '@/config/paths';
import type { RevisionMetadataWithEntityIdentifier } from '@/types/revisions';

export function RevisionLink({
  revision,
  compare = true,
  edit = false,
}: {
  revision: RevisionMetadataWithEntityIdentifier;
  compare?: boolean;
  edit?: boolean;
}) {
  if (
    revision.entityType !== 'Guitar' &&
    revision.entityType !== 'Brand' &&
    revision.entityType !== 'Luthier' &&
    revision.entityType !== 'Material' &&
    revision.entityType !== 'Construction / Grade' &&
    revision.entityType !== 'Pickup' &&
    revision.entityType !== 'String set' &&
    revision.entityType !== 'Tuner machine head' &&
    revision.entityType !== 'Tutorial' &&
    revision.entityType !== 'Guitarist'
  )
    return (
      <span>
        r{revision.id} ({revision.entityType} page unavailable)
      </span>
    );
  if (
    revision.entityId === null &&
    (revision.status === 'Committed' || revision.parentRevisionId !== null)
  )
    return (
      <span>
        r{revision.id} ({revision.entityType.toLowerCase()} deleted)
      </span>
    );
  const path =
    revision.entityType === 'Tutorial'
      ? `/tutorials/${revision.entityId ?? 'new'}/revisions/${revision.id}`
      : revision.entityType === 'Brand'
        ? brandRevisionPath({ brandId: revision.entityId, id: revision.id })
        : revision.entityType === 'Luthier'
          ? luthierRevisionPath({
              luthierId: revision.entityId,
              id: revision.id,
            })
          : revision.entityType === 'Guitarist'
            ? guitaristRevisionPath({
                guitaristId: revision.entityId,
                id: revision.id,
              })
            : revision.entityType === 'Pickup'
              ? pickupRevisionPath({
                  pickupId: revision.entityId,
                  id: revision.id,
                })
              : revision.entityType === 'String set'
                ? stringSetRevisionPath({
                    stringSetId: revision.entityId,
                    id: revision.id,
                  })
                : revision.entityType === 'Tuner machine head'
                  ? tunerMachineHeadRevisionPath({
                      tunerMachineHeadId: revision.entityId,
                      id: revision.id,
                    })
                  : revision.entityType === 'Material'
                    ? materialRevisionPath(
                        'materials',
                        revision.entityId,
                        revision.id,
                      )
                    : revision.entityType === 'Construction / Grade'
                      ? materialRevisionPath(
                          'material-construction-grades',
                          revision.entityId,
                          revision.id,
                        )
                      : revisionPath({
                          guitarId: revision.entityId,
                          id: revision.id,
                        });
  return (
    <Link
      to={`${path}${edit && revision.entityType !== 'Material' && revision.entityType !== 'Construction / Grade' ? '/edit' : compare && revision.parentRevisionId ? `/${revision.parentRevisionId}` : ''}`}
    >
      r{revision.id}
    </Link>
  );
}
