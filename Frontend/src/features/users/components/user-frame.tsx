import { useQuery } from '@tanstack/react-query';
import { Link, NavLink, Outlet, useParams } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import styles from '@/components/ui/tabs.module.css';
import { useAuth } from '@/lib/auth';
import { ApiError } from '@/utils/errors';

import { getUserQueryOptions } from '../api/get-user';

export function UserFrame() {
  const { username } = useParams();
  const { user } = useAuth();
  const result = useQuery(getUserQueryOptions(username));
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
      <nav className={styles.tabs} aria-label="User">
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
