import {
  Link,
  Navigate,
  Outlet,
  useLocation,
  useRouteError,
} from 'react-router';
import { useAuth } from '../features/auth/use-auth';
import { ErrorPanel } from './feedback';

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

export function RequireAdmin() {
  const { user, roles } = useAuth();
  const location = useLocation();
  if (!user)
    return (
      <Navigate
        replace
        to={`/signin?${new URLSearchParams({ redirectUrl: location.pathname + location.search + location.hash })}`}
      />
    );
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

export function Restricted() {
  const { user } = useAuth();
  return (
    <>
      <h2>Restricted</h2>
      <p>Signed in as @{user?.username}.</p>
    </>
  );
}

export function RouteError() {
  const error = useRouteError();
  return (
    <main className="mainframe">
      <h1>Unable to display this page</h1>
      <ErrorPanel error={error} />
      <Link to="/guitars">All Guitars</Link>{' '}
      <button type="button" onClick={() => window.location.reload()}>
        Reload
      </button>
    </main>
  );
}
