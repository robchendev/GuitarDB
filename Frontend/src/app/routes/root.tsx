import { useEffect, useRef } from 'react';
import { Outlet, useLocation, useSubmit } from 'react-router';

import { AppNavigation } from '@/components/layout/app-navigation';
import { useAuth } from '@/lib/auth';
import { canModerate } from '@/utils/roles';

import styles from './root.module.css';

export default function Shell() {
  const { user, roles } = useAuth();
  const location = useLocation();
  const submit = useSubmit();
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    main.current?.focus();
    window.scrollTo(0, 0);
  }, [location.pathname, user?.id]);
  return (
    <>
      <AppNavigation
        username={user?.username ?? null}
        isAdmin={roles.includes('Admin')}
        isModerator={canModerate(roles)}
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
        <Outlet key={user?.id ?? 'anonymous'} />
      </main>
    </>
  );
}
