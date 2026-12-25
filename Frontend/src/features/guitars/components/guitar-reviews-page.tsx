import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';

import { EntityFrame } from '@/components/entities/entity-frame';
import { QueryFeedback } from '@/components/entities/query-feedback';
import { EntityDetails } from '@/components/ui/details/entity-details';
import { ApiError } from '@/utils/errors';
import { routeId } from '@/utils/pagination';

import { getGuitarQueryOptions } from '../api/get-guitar';

import { guitarDefinition } from './guitar-definition';
import { Reviews } from './reviews';

export function GuitarReviewsPage() {
  const { id: rawId } = useParams();
  const id = routeId(rawId);
  const guitar = useQuery({
    ...getGuitarQueryOptions(id ?? 0),
    enabled: id !== null,
  });
  if (
    id === null ||
    (guitar.error instanceof ApiError && guitar.error.status === 404)
  )
    return (
      <EntityDetails
        title="Guitar Not Found"
        navigation={<Link to="/guitars">All Guitars</Link>}
      />
    );
  return (
    <>
      <EntityDetails
        title={guitar.data?.name}
        navigation={<EntityFrame entity={guitarDefinition} id={id} />}
        feedback={<QueryFeedback query={guitar} loading="Loading guitar..." />}
      >
        <h2>Reviews</h2>
      </EntityDetails>
      {guitar.data && <Reviews key={id} guitarId={id} />}
    </>
  );
}
