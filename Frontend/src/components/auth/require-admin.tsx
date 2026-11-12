import { Link, Outlet } from 'react-router';

import { useAuth } from '@/lib/auth';

import { RequireAuth } from './require-auth';

export function RequireAdmin() {
  const { user, roles } = useAuth();
  if (!user) return <RequireAuth />;
  return roles.includes('Admin') ? (
    <Outlet />
  ) : (
    <div role="alert">
      <h1>Access denied</h1>
      <p>You cannot access this page.</p>
      <Link to="/">Home</Link>
    </div>
  );
}
