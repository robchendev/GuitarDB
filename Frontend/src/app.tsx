import { RouterProvider } from 'react-router/dom';
import { router } from './router';
import { useAuth, useSessionSync } from './features/auth/use-auth';
import { Notification } from './components/notification';
import { LoadingIndicator } from './components/loading-indicator';
import { useEffect } from 'react';
import { getServerDiagnostic, subscribeServerDiagnostics } from './lib/errors';

export function App() {
  useSessionSync();
  const { notice } = useAuth();
  useEffect(
    () =>
      subscribeServerDiagnostics(() => {
        if (getServerDiagnostic()) void router.navigate('/admin/server-error');
      }),
    [],
  );
  return (
    <>
      <LoadingIndicator />
      {notice && (
        <p className="session-notice" role="alert">
          {notice}
        </p>
      )}
      <RouterProvider router={router} />
      <Notification />
    </>
  );
}
