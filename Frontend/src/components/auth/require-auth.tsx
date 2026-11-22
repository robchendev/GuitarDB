import { useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';

import { useAuth } from '@/lib/auth';

export function RequireAuth({
  keepEditorOpen = false,
}: {
  keepEditorOpen?: boolean;
}) {
  const location = useLocation();
  return (
    <AuthGate
      key={keepEditorOpen ? location.pathname : undefined}
      keepEditorOpen={keepEditorOpen}
    />
  );
}

function AuthGate({ keepEditorOpen }: { keepEditorOpen: boolean }) {
  const { user, signInAgainFor } = useAuth();
  const location = useLocation();
  const [openedBy] = useState(user?.id);
  const recovering =
    keepEditorOpen && signInAgainFor !== null && openedBy === signInAgainFor;
  if (!user && !recovering)
    return (
      <Navigate
        replace
        to={`/signin?${new URLSearchParams({ redirectUrl: location.pathname + location.search + location.hash })}`}
      />
    );
  return <Outlet />;
}
