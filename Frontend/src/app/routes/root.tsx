import { useEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';

import { AppNavigation } from '@/components/layout/app-navigation';
import { useAuth } from '@/lib/auth';
import { signOut } from '@/stores/session';
import { canModerate } from '@/utils/roles';

import styles from './root.module.css';

export default function Shell() {
  const { user, roles } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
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
          void navigate('/', { flushSync: true });
          signOut();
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
