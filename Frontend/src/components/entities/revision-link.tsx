import { Link } from 'react-router';

import {
  brandRevisionPath,
  guitaristRevisionPath,
  luthierRevisionPath,
  revisionPath,
} from '@/config/paths';
import type { RevisionMetadataWithEntityIdentifier } from '@/types/revisions';

export function RevisionLink({
  revision,
  compare = true,
  returnTo,
  edit = false,
}: {
  revision: RevisionMetadataWithEntityIdentifier;
  compare?: boolean;
  returnTo?: string;
  edit?: boolean;
}) {
  if (
    revision.entityType !== 'Guitar' &&
    revision.entityType !== 'Brand' &&
    revision.entityType !== 'Luthier' &&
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
    revision.entityType === 'Brand'
      ? brandRevisionPath({ brandId: revision.entityId, id: revision.id })
      : revision.entityType === 'Luthier'
        ? luthierRevisionPath({ luthierId: revision.entityId, id: revision.id })
        : revision.entityType === 'Guitarist'
          ? guitaristRevisionPath({
              guitaristId: revision.entityId,
              id: revision.id,
            })
          : revisionPath({ guitarId: revision.entityId, id: revision.id });
  return (
    <Link
      to={`${path}${edit ? '/edit' : compare && revision.parentRevisionId ? `/${revision.parentRevisionId}` : ''}`}
      {...(returnTo ? { state: { moderationReturnTo: returnTo } } : {})}
    >
      r{revision.id}
    </Link>
  );
}
