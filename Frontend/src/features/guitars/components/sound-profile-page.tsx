import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';

import { EntityFrame } from '@/components/entities/entity-frame';
import { QueryFeedback } from '@/components/entities/query-feedback';
import { EntityDetails } from '@/components/ui/details/entity-details';
import { ApiError } from '@/utils/errors';
import { routeId } from '@/utils/pagination';

import { getGuitarQueryOptions } from '../api/get-guitar';
import { isAcousticGuitar } from '../types/specifications';

import { guitarDefinition } from './guitar-definition';
import { Reviews } from './reviews';
import { SoundProfileList } from './sound-profile-list';
import { StoredSoundProfileVote } from './stored-sound-profile-vote';

export function SoundProfilePage({ view }: { view: 'reviews' | 'votes' }) {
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
        {view === 'reviews' ? (
          <h2>Reviews</h2>
        ) : (
          isAcousticGuitar(result.data?.guitarType) && <h2>Recent votes</h2>
        )}
      </EntityDetails>
      {result.data &&
        (view === 'reviews' ? (
          <Reviews key={`${id}:reviews`} guitarId={id} />
        ) : isAcousticGuitar(result.data.guitarType) ? (
          <SoundProfileList key={`${id}:votes`} guitarId={id} />
        ) : (
          <StoredSoundProfileVote key={id} guitarId={id} />
        ))}
    </>
  );
}
