import { useQuery } from '@tanstack/react-query';
import { useEffect, useLayoutEffect, useRef } from 'react';
import {
  matchPath,
  Link,
  Outlet,
  useLocation,
  useMatches,
  useSubmit,
} from 'react-router';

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
  const post = new URLSearchParams(location.search).get('post');
  const hasDiscussionAnchor =
    post !== null &&
    /^[1-9]\d*$/.test(post) &&
    location.hash === `#post-${post}` &&
    ['/forums/threads/:id', '/guitars/:id/reviews/:userId'].some(
      (path) => matchPath(path, location.pathname) !== null,
    );
  const submit = useSubmit();
  const header = useRef<HTMLElement>(null);
  const main = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const toolbar = header.current;
    const content = main.current;
    if (!toolbar || !content) return;

    const updateHeaderHeight = () => {
      content.style.setProperty(
        '--sticky-header-height',
        `${toolbar.getBoundingClientRect().height}px`,
      );
    };
    updateHeaderHeight();
    if (typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(updateHeaderHeight);
    observer.observe(toolbar, { box: 'border-box' });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (hasDiscussionAnchor) return;
    main.current?.focus();
    window.scrollTo(0, 0);
  }, [hasDiscussionAnchor, location.pathname, outletKey]);
  return (
    <>
      <AppNavigation
        headerRef={header}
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
      <footer className={styles.footer}>
        <Link to="/third-party-licenses">Third-party licenses</Link>
      </footer>
    </>
  );
}
