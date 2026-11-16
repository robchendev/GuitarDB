import { useQuery } from '@tanstack/react-query';
import { Link, useLocation, useParams } from 'react-router';
import { z } from 'zod';

import { ErrorPanel } from '@/components/errors/error-panel';
import { EntityDetails } from '@/components/ui/details/entity-details';
import { ApiError } from '@/utils/errors';
import { routeId } from '@/utils/pagination';

import { getGuitarQueryOptions } from '../api/get-guitar';

import { GuitarTabs } from './guitar-tabs';

const directoryState = z.object({
  directory: z.string().regex(/^\/guitars(?:[?#]|$)/),
});

export function GuitarDetails() {
  const { id: rawId } = useParams();
  const id = routeId(rawId);
  const result = useQuery({
    ...getGuitarQueryOptions(id ?? 0),
    enabled: id !== null,
  });
  const location = useLocation();
  const state = directoryState.safeParse(location.state);
  const directory = state.success ? state.data.directory : '/guitars';
  const guitar = result.data;
  const paragraphs =
    guitar?.description?.split('\n').filter((paragraph) => paragraph.trim()) ??
    [];
  if (
    id === null ||
    (result.error instanceof ApiError && result.error.status === 404)
  ) {
    return (
      <EntityDetails
        title="Guitar Not Found"
        navigation={<Link to={directory}>All Guitars</Link>}
      />
    );
  }
  return (
    <EntityDetails
      title={guitar?.name}
      navigation={<GuitarTabs id={id} directory={directory} />}
      feedback={
        <>
          {result.isFetching && <p role="status">Loading guitar...</p>}
          {result.isError && (
            <ErrorPanel
              error={result.error}
              retry={() => {
                void result.refetch();
              }}
            />
          )}
        </>
      }
      metadata={
        guitar && (
          <>
            <dt>ID</dt>
            <dd>{guitar.id}</dd>
            <dt>Name</dt>
            <dd>{guitar.name}</dd>
            <dt>Luthier</dt>
            <dd>{guitar.luthier?.name ?? '\u2014'}</dd>
          </>
        )
      }
    >
      {guitar && (
        <>
          <h2>Description</h2>
          {paragraphs.length ? (
            paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)
          ) : (
            <p>{'\u2014'}</p>
          )}
        </>
      )}
    </EntityDetails>
  );
}
