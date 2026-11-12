import { Navigate, Outlet, useLocation } from 'react-router';

import { useAuth } from '@/lib/auth';

export function RequireAuth() {
  const { user } = useAuth();
  const location = useLocation();
  return user ? (
    <Outlet />
  ) : (
    <Navigate
      replace
      to={`/signin?${new URLSearchParams({ redirectUrl: location.pathname + location.search + location.hash })}`}
    />
  );
}
