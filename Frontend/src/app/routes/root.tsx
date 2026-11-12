import { useEffect, useRef } from 'react';
import {
  MdMenu,
  MdOutlineAdminPanelSettings,
  MdOutlineHome,
  MdOutlineLogout,
  MdOutlinePerson2,
  MdOutlineSettings,
  MdOutlineShield,
  MdOutlineSquare,
  MdOutlineSupervisorAccount,
  MdOutlineWarehouse,
} from 'react-icons/md';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';

import { useAuth } from '@/lib/auth';
import { signOut } from '@/stores/session';

import styles from './root.module.css';

export default function Shell() {
  const { user, roles } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const sidebar = useRef<HTMLDialogElement>(null);
  const userMenu = useRef<HTMLDetailsElement>(null);
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    sidebar.current?.close();
    if (userMenu.current) userMenu.current.open = false;
  }, [location.key]);
  useEffect(() => {
    main.current?.focus();
    window.scrollTo(0, 0);
  }, [location.pathname, user?.id]);
  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !userMenu.current?.contains(event.target) &&
        userMenu.current
      ) {
        userMenu.current.open = false;
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && userMenu.current?.open) {
        userMenu.current.open = false;
        userMenu.current.querySelector('summary')?.focus();
      }
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, []);
  return (
    <>
      <a className={styles.skipLink} href="#main-content">
        Skip to content
      </a>
      <header className={styles.header}>
        <div className={styles.start}>
          <button
            className={styles.iconButton}
            type="button"
            aria-label="Open navigation"
            onClick={() => sidebar.current?.showModal()}
          >
            <MdMenu aria-hidden="true" />
          </button>
          <h1>
            <Link to="/">GuitarDB</Link>
          </h1>
          {roles.includes('Admin') &&
            /^\/admin(?:\/|$)/.test(location.pathname) && (
              <div className={styles.badge}>Admin</div>
            )}
        </div>
        <div className={styles.end}>
          {user ? (
            <details className={styles.userMenu} ref={userMenu}>
              <summary>@{user.username}</summary>
              <ul>
                <li>
                  <Link to={`/users/${encodeURIComponent(user.username)}`}>
                    <MdOutlinePerson2 aria-hidden="true" />
                    Profile
                  </Link>
                </li>
                <li>
                  <Link to="/settings">
                    <MdOutlineSettings aria-hidden="true" />
                    Settings
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      void navigate('/', { flushSync: true });
                      signOut();
                    }}
                  >
                    <MdOutlineLogout aria-hidden="true" />
                    Sign Out
                  </button>
                </li>
              </ul>
            </details>
          ) : (
            <Link
              className={styles.signInButton}
              to={`/signin?${new URLSearchParams({ redirectUrl: location.pathname + location.search + location.hash })}`}
            >
              <MdOutlinePerson2 aria-hidden="true" /> Sign in
            </Link>
          )}
        </div>
      </header>
      <dialog
        className={styles.sidebar}
        ref={sidebar}
        aria-labelledby="navigation-title"
        closedby="any"
      >
        <div className={styles.start}>
          <button
            className={`${styles.iconButton} ${styles.sidebarMenuButton}`}
            type="button"
            aria-label="Close navigation"
            onClick={() => sidebar.current?.close()}
          >
            <MdMenu aria-hidden="true" />
          </button>
          <h1 id="navigation-title">GuitarDB</h1>
        </div>
        <nav aria-label="Main navigation">
          <ul>
            <li>
              <NavLink to="/" end>
                <MdOutlineHome aria-hidden="true" />
                Home
              </NavLink>
            </li>
            <li>
              <NavLink to="/users" end>
                <MdOutlineSupervisorAccount aria-hidden="true" />
                Users
              </NavLink>
            </li>
            <li>
              <NavLink to="/guitars" end>
                <MdOutlineWarehouse aria-hidden="true" />
                Guitars
              </NavLink>
            </li>
            <li>
              <NavLink to="/restricted" end>
                <MdOutlineShield aria-hidden="true" />
                Restricted
              </NavLink>
            </li>
          </ul>
          <hr />
          {roles.includes('Admin') && (
            <>
              <h4>Admin</h4>
              <ul>
                <li>
                  <NavLink to="/admin/users" end>
                    <MdOutlineAdminPanelSettings aria-hidden="true" />
                    User Manager
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/admin/guitars" end>
                    <MdOutlineSquare aria-hidden="true" />
                    Guitar Manager
                  </NavLink>
                </li>
              </ul>
              <hr />
            </>
          )}
        </nav>
        <div className={styles.end}>Footer... To do...</div>
      </dialog>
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
