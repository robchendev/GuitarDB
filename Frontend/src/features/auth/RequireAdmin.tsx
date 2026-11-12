import { Link, Outlet } from 'react-router';
import { RequireAuth } from './RequireAuth';
import { useAuth } from './useAuth';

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
