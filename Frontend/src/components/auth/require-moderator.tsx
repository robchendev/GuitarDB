import { Link, Outlet } from 'react-router';

import { useAuth } from '@/lib/auth';
import { canModerate } from '@/utils/roles';

import { RequireAuth } from './require-auth';

export function RequireModerator() {
  const { user, roles } = useAuth();
  if (!user) return <RequireAuth />;
  return canModerate(roles) ? (
    <Outlet />
  ) : (
    <div role="alert">
      <h1>Access denied</h1>
      <p>You cannot access this page.</p>
      <Link to="/">Home</Link>
    </div>
  );
}
