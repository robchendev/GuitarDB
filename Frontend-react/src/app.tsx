import { RouterProvider } from 'react-router/dom';
import { router } from './router';
import { useAuth, useSessionSync } from './features/auth/use-auth';
import { Notification } from './components/notification';

export function App() {
  useSessionSync();
  const { notice } = useAuth();
  return (
    <>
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
