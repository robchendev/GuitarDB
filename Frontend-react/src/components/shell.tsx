import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { useIsFetching, useIsMutating } from '@tanstack/react-query';
import {
  MdMenu,
  MdClose,
  MdOutlineHome,
  MdOutlineSupervisorAccount,
  MdOutlineWarehouse,
  MdOutlineShield,
  MdOutlinePerson2,
  MdOutlineSettings,
  MdOutlineLogout,
} from 'react-icons/md';
import { LegacyLink } from './legacy-link';
import { useAuth } from '../features/auth/use-auth';
import { signOut } from '../features/auth/session';

export function Shell() {
  const { user, roles } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const sidebar = useRef<HTMLDialogElement>(null);
  const userMenu = useRef<HTMLDetailsElement>(null);
  const main = useRef<HTMLElement>(null);
  const fetching = useIsFetching();
  const mutating = useIsMutating();
  useEffect(() => {
    sidebar.current?.close();
    if (userMenu.current) userMenu.current.open = false;
  }, [location.key]);
  useEffect(() => {
    main.current?.focus();
    window.scrollTo(0, 0);
  }, [location.pathname]);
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
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="header-container">
        <div className="start">
          <button
            className="icon-button"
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
              <div className="badge">Admin</div>
            )}
        </div>
        <div className="end">
          {user ? (
            <details className="user-menu" ref={userMenu}>
              <summary className="user-handle">@{user.username}</summary>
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
              className="sign-in-button"
              to={`/signin?${new URLSearchParams({ redirectUrl: location.pathname + location.search + location.hash })}`}
            >
              <MdOutlinePerson2 aria-hidden="true" /> Sign in
            </Link>
          )}
        </div>
      </header>
      {Boolean(fetching || mutating) && (
        <div className="loading-indicator" role="status" aria-label="Loading" />
      )}
      <dialog
        className="sidebar"
        ref={sidebar}
        aria-labelledby="navigation-title"
        closedby="any"
      >
        <div className="start">
          <button
            className="icon-button"
            type="button"
            aria-label="Close navigation"
            onClick={() => sidebar.current?.close()}
          >
            <MdClose aria-hidden="true" />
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
              <NavLink to="/users">
                <MdOutlineSupervisorAccount aria-hidden="true" />
                Users
              </NavLink>
            </li>
            <li>
              <NavLink to="/guitars">
                <MdOutlineWarehouse aria-hidden="true" />
                Guitars
              </NavLink>
            </li>
            <li>
              <NavLink to="/restricted">
                <MdOutlineShield aria-hidden="true" />
                Restricted
              </NavLink>
            </li>
            <li>
              <LegacyLink to="/sandbox">Development Sandbox</LegacyLink>
            </li>
            <li>
              <LegacyLink to="/lorem-ipsum">Lorem Ipsum</LegacyLink>
            </li>
          </ul>
          {roles.includes('Admin') && (
            <>
              <hr />
              <h4>Admin</h4>
              <ul>
                <li>
                  <NavLink to="/admin/users">User Manager</NavLink>
                </li>
                <li>
                  <NavLink to="/admin/guitars">Guitar Manager</NavLink>
                </li>
              </ul>
            </>
          )}
        </nav>
      </dialog>
      <main className="mainframe" id="main-content" tabIndex={-1} ref={main}>
        <Outlet />
      </main>
    </>
  );
}
