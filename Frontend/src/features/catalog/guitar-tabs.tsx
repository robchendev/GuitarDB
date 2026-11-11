import { Link, NavLink } from 'react-router';

export function GuitarTabs({
  id,
  directory = '/guitars',
}: {
  id: number | null;
  directory?: string;
}) {
  return (
    <nav className="tabs" aria-label="Guitar">
      <Link to={directory}>All Guitars</Link>
      {id !== null && (
        <>
          <NavLink to={`/guitars/${id}`} end>
            Details
          </NavLink>
          <NavLink to={`/guitars/${id}/edit`}>Edit</NavLink>
          <NavLink to={`/guitars/${id}/revisions`} end>
            History
          </NavLink>
        </>
      )}
    </nav>
  );
}
