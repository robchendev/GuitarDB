import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';

import { EntityFrame } from '@/components/entities/entity-frame';
import { QueryFeedback } from '@/components/entities/query-feedback';
import { EntityDetails } from '@/components/ui/details/entity-details';
import { ApiError } from '@/utils/errors';
import { routeId } from '@/utils/pagination';

import { getGuitarQueryOptions } from '../api/get-guitar';

import { guitarDefinition } from './guitar-definition';
import { SoundProfileList } from './sound-profile-list';
import { Reviews } from './reviews';

export function SoundProfilePage({ view }: { view: 'votes' | 'reviews' }) {
  const { id: rawId } = useParams();
  const id = routeId(rawId);
  const result = useQuery({
    ...getGuitarQueryOptions(id ?? 0),
    enabled: id !== null,
  });
  if (
    id === null ||
    (result.error instanceof ApiError && result.error.status === 404)
  ) {
    return (
      <EntityDetails
        title="Guitar Not Found"
        navigation={<Link to="/guitars">All Guitars</Link>}
      />
    );
  }
  return (
    <>
      <EntityDetails
        title={result.data?.name}
        navigation={<EntityFrame entity={guitarDefinition} id={id} />}
        feedback={<QueryFeedback query={result} loading="Loading guitar..." />}
      >
        <h2>{view === 'votes' ? 'Recent votes' : 'Reviews'}</h2>
      </EntityDetails>
      {result.data &&
        (view === 'reviews' ? (
          <Reviews key={`${id}:reviews`} guitarId={id} />
        ) : (
          <SoundProfileList key={`${id}:votes`} guitarId={id} />
        ))}
    </>
  );
}
