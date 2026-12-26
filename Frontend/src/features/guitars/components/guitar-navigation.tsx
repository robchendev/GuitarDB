import { useQuery } from '@tanstack/react-query';
import { NavLink } from 'react-router';

import { getGuitarQueryOptions } from '../api/get-guitar';
import { isAcousticGuitar } from '../types/specifications';

export function GuitarNavigation({ id }: { id: number }) {
  const guitar = useQuery(getGuitarQueryOptions(id));
  return (
    <>
      {isAcousticGuitar(guitar.data?.guitarType) && (
        <NavLink to={`/guitars/${id}/sound-profiles`} end>
          SP Votes
        </NavLink>
      )}
      <NavLink to={`/guitars/${id}/reviews`} end>
        Reviews
      </NavLink>
    </>
  );
}
