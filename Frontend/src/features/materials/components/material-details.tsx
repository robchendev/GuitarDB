import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';

import { QueryFeedback } from '@/components/entities/query-feedback';
import { EntityDetails } from '@/components/ui/details/entity-details';
import { useAuth } from '@/lib/auth';
import { ApiError } from '@/utils/errors';
import { routeId } from '@/utils/pagination';

import { getMaterialQueryOptions } from '../api/get-material';
import type { MaterialResource } from '../types/material';

export function MaterialDetails({ resource }: { resource: MaterialResource }) {
  const { roles } = useAuth();
  const { id: rawId } = useParams();
  const id = routeId(rawId);
  const result = useQuery({
    ...getMaterialQueryOptions(resource, id ?? 0),
    enabled: id !== null,
  });
  const label = resource === 'materials' ? 'Material' : 'Construction / Grade';
  const material = result.data;
  const notFound =
    id === null ||
    (result.error instanceof ApiError && result.error.status === 404);
  return (
    <EntityDetails
      title={notFound ? `${label} Not Found` : material?.name}
      navigation={
        roles.includes('Admin') && (
          <Link to={`/admin/${resource}`}>
            {resource === 'materials' ? 'Materials' : 'Construction / Grade'}
          </Link>
        )
      }
      feedback={
        !notFound && (
          <QueryFeedback
            query={result}
            loading={`Loading ${label.toLowerCase()}...`}
          />
        )
      }
      metadata={
        material && (
          <>
            <dt>ID</dt>
            <dd>{material.id}</dd>
          </>
        )
      }
    >
      {material && (
        <>
          <h2>Description</h2>
          {material.description?.trim() ? (
            material.description
              .split('\n')
              .filter((paragraph) => paragraph.trim())
              .map((paragraph, index) => <p key={index}>{paragraph}</p>)
          ) : (
            <p>{'\u2014'}</p>
          )}
        </>
      )}
    </EntityDetails>
  );
}
