import { useQuery } from '@tanstack/react-query';
import { Link, NavLink, Outlet, useParams } from 'react-router';
import { ErrorPanel } from '../../components/ErrorPanel';
import { ApiError } from '../../lib/errors';
import { useAuth } from '../auth/useAuth';
import { userOptions } from './queries';

export function UserFrame() {
  const { username } = useParams();
  const { user } = useAuth();
  const result = useQuery(userOptions(username));
  if (!username || username.length > 20)
    return <ErrorPanel error={new Error('Invalid username.')} />;
  if (result.isPending) return <p role="status">Loading user...</p>;
  if (result.isError) {
    if (result.error instanceof ApiError && result.error.status === 404)
      return (
        <>
          <h1>Member Not Found</h1>
          <Link to="/users">All Users</Link>
        </>
      );
    return (
      <ErrorPanel
        error={result.error}
        retry={() => {
          void result.refetch();
        }}
      />
    );
  }
  const member = result.data;
  const base = `/users/${encodeURIComponent(member.username ?? username)}`;
  return (
    <>
      <nav className="tabs" aria-label="User">
        {member.id !== user?.id && <Link to="/users">&lt;&lt; All Users</Link>}
        <NavLink to={base} end>
          Details
        </NavLink>
        <NavLink to={`${base}/contributions`}>Contributions</NavLink>
        {member.id === user?.id && (
          <NavLink to={`${base}/revisions`}>My Revisions</NavLink>
        )}
      </nav>
      <Outlet context={member} />
    </>
  );
}
