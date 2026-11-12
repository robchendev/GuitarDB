import { useEffect } from 'react';
import { RouterProvider } from 'react-router/dom';
import { LoadingIndicator } from '../components/LoadingIndicator';
import { Notification } from '../components/Notification';
import { useAuth, useSessionSync } from '../features/auth/useAuth';
import { getServerDiagnostic, subscribeServerDiagnostics } from '../lib/errors';
import { router } from './router';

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
