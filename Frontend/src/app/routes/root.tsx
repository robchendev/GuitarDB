import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { Outlet, useLocation, useMatches, useSubmit } from 'react-router';

import { AppNavigation } from '@/components/layout/app-navigation';
import { editorAuthRouteId } from '@/config/paths';
import { unreadNotificationsQuery } from '@/features/notifications/api/get-notifications';
import { useAuth } from '@/lib/auth';
import { canModerate } from '@/utils/roles';

import styles from './root.module.css';

export default function Shell() {
  const { user, roles, signInAgainFor } = useAuth();
  const unread = useQuery(unreadNotificationsQuery(user?.id ?? null));
  const usesEditor = useMatches().some(({ id }) => id === editorAuthRouteId);
  const editorRecovery = usesEditor ? signInAgainFor : null;
  const outletKey = user?.id ?? editorRecovery ?? 'anonymous';
  const location = useLocation();
  const submit = useSubmit();
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    main.current?.focus();
    window.scrollTo(0, 0);
  }, [location.pathname, outletKey]);
  return (
    <>
      <AppNavigation
        username={user?.username ?? null}
        hasUnreadNotifications={unread.data === true}
        isAdmin={roles.includes('Admin')}
        isModerator={canModerate(roles)}
        signInAgainFor={editorRecovery}
        onSignOut={() => {
          void submit(null, { action: '/signout', method: 'post' });
        }}
      />
      <main
        className={styles.mainframe}
        id="main-content"
        tabIndex={-1}
        ref={main}
      >
        <Outlet key={outletKey} />
      </main>
    </>
  );
}
