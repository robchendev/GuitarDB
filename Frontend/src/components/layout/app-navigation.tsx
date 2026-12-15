import { useEffect, useId, useRef, type Ref } from 'react';
import {
  MdClose,
  MdMenu,
  MdOutlineDarkMode,
  MdOutlineLightMode,
  MdOutlineAdminPanelSettings,
  MdOutlineLogout,
  MdOutlineNotifications,
  MdOutlinePerson2,
  MdOutlineSettings,
  MdOutlineSquare,
  MdOutlineSupervisorAccount,
  MdOutlineWarehouse,
} from 'react-icons/md';
import { Link, NavLink, useLocation } from 'react-router';

import { editorSignInPath } from '@/config/paths';
import { Z_INDEX_RECORD } from '@/config/z-index-record';
import { useTheme } from '@/hooks/use-theme';

import styles from './app-navigation.module.css';

export function AppNavigation({
  username,
  headerRef,
  hasUnreadNotifications = false,
  isAdmin,
  isModerator = false,
  signInAgainFor = null,
  onSignOut,
}: {
  username: string | null;
  headerRef?: Ref<HTMLElement>;
  hasUnreadNotifications?: boolean;
  isAdmin: boolean;
  isModerator?: boolean;
  signInAgainFor?: number | null;
  onSignOut: () => void;
}) {
  const location = useLocation();
  const { theme, notice, toggle } = useTheme();
  const themeLabel =
    theme === 'light' ? 'Switch to Soft dark' : 'Switch to Light default';
  const sidebar = useRef<HTMLDialogElement>(null);
  const userMenu = useRef<HTMLDetailsElement>(null);
  const navigationId = useId();
  const titleId = useId();
  useEffect(() => {
    sidebar.current?.close();
    if (userMenu.current) userMenu.current.open = false;
  }, [location.key]);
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
      <a
        className={styles.skipLink}
        href="#main-content"
        style={{ zIndex: Z_INDEX_RECORD.skipLink }}
      >
        Skip to content
      </a>
      <header
        ref={headerRef}
        className={`${styles.toolbar} ${styles.header}`}
        style={{ zIndex: Z_INDEX_RECORD.navigation }}
      >
        <div className={styles.start}>
          <button
            className={styles.iconButton}
            type="button"
            aria-label="Open navigation"
            aria-haspopup="dialog"
            aria-controls={navigationId}
            onClick={() => sidebar.current?.showModal()}
          >
            <MdMenu aria-hidden="true" />
          </button>
          <div className={styles.brandGroup}>
            <h1 className={styles.brand}>
              <Link to="/">GuitarDB</Link>
            </h1>
            {isAdmin && /^\/admin(?:\/|$)/.test(location.pathname) && (
              <span className={styles.badge}>Admin</span>
            )}
          </div>
        </div>
        <div className={styles.end}>
          {username ? (
            <>
              <NavLink
                to="/notifications"
                className={() => styles.iconButton}
                aria-label={
                  hasUnreadNotifications
                    ? 'Notifications (unread)'
                    : 'Notifications'
                }
                title="Notifications"
              >
                <span
                  className={styles.notificationIcon}
                  data-unread={hasUnreadNotifications || undefined}
                  aria-hidden="true"
                >
                  <MdOutlineNotifications />
                </span>
              </NavLink>
              <details className={styles.userMenu} ref={userMenu}>
                <summary>@{username}</summary>
                <ul>
                  <li>
                    <Link to="/drafts">My drafts</Link>
                  </li>
                  <li>
                    <Link to={`/users/${encodeURIComponent(username)}`}>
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
                    <button type="button" onClick={onSignOut}>
                      <MdOutlineLogout aria-hidden="true" />
                      Sign Out
                    </button>
                  </li>
                </ul>
              </details>
            </>
          ) : (
            <Link
              className={styles.signInButton}
              to={
                signInAgainFor === null
                  ? `/signin?${new URLSearchParams({ redirectUrl: location.pathname + location.search + location.hash })}`
                  : editorSignInPath(signInAgainFor)
              }
              target={signInAgainFor === null ? undefined : '_blank'}
              rel={signInAgainFor === null ? undefined : 'noopener'}
              aria-label={
                signInAgainFor === null
                  ? undefined
                  : 'Sign in again (opens in a new tab)'
              }
            >
              <MdOutlinePerson2 aria-hidden="true" />
              {signInAgainFor === null ? 'Sign in' : 'Sign in again'}
            </Link>
          )}
        </div>
      </header>
      <dialog
        className={styles.sidebar}
        ref={sidebar}
        id={navigationId}
        aria-labelledby={titleId}
        closedby="any"
      >
        <div className={styles.toolbar}>
          <div className={styles.start}>
            <button
              className={styles.iconButton}
              type="button"
              aria-label="Close navigation"
              onClick={() => sidebar.current?.close()}
            >
              <MdClose aria-hidden="true" />
            </button>
            <div className={styles.sidebarBrand}>
              <h2 className={styles.brand} id={titleId}>
                GuitarDB
              </h2>
              <button
                className={styles.iconButton}
                type="button"
                aria-label={themeLabel}
                title={themeLabel}
                onClick={toggle}
              >
                {theme === 'light' ? (
                  <MdOutlineDarkMode aria-hidden="true" />
                ) : (
                  <MdOutlineLightMode aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>
        {notice && (
          <p className={styles.themeNotice} role="status">
            {notice}
          </p>
        )}
        <nav
          aria-label="Main navigation"
          onClickCapture={(event) => {
            // Close the sidebar before the router can open a leave confirmation.
            if (
              event.button === 0 &&
              !event.defaultPrevented &&
              !event.metaKey &&
              !event.ctrlKey &&
              !event.shiftKey &&
              !event.altKey &&
              event.target instanceof Element &&
              event.target.closest('a')
            ) {
              sidebar.current?.close();
            }
          }}
        >
          <ul>
            <li>
              <NavLink to="/recent-changes">Recent changes</NavLink>
            </li>
            <li>
              <NavLink to="/forums">Forums</NavLink>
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
              <NavLink to="/brands" end>
                <MdOutlineWarehouse aria-hidden="true" />
                Brands
              </NavLink>
            </li>
            <li>
              <NavLink to="/luthiers" end>
                <MdOutlineWarehouse aria-hidden="true" />
                Luthiers
              </NavLink>
            </li>
            <li>
              <NavLink to="/materials" end>
                <MdOutlineWarehouse aria-hidden="true" />
                Materials
              </NavLink>
            </li>
            <li>
              <NavLink to="/pickups" end>
                <MdOutlineWarehouse aria-hidden="true" />
                Pickups
              </NavLink>
            </li>
            <li>
              <NavLink to="/string-sets" end>
                <MdOutlineWarehouse aria-hidden="true" />
                String sets
              </NavLink>
            </li>
            <li>
              <NavLink to="/guitarists" end>
                <MdOutlinePerson2 aria-hidden="true" />
                Guitarists
              </NavLink>
            </li>
          </ul>
          {isModerator && (
            <div className={styles.adminSection}>
              <h3>Moderation</h3>
              <ul>
                <li>
                  <NavLink to="/moderation" end>
                    <MdOutlineAdminPanelSettings aria-hidden="true" />
                    Moderation controls
                  </NavLink>
                </li>
              </ul>
            </div>
          )}
          {isAdmin && (
            <div className={styles.adminSection}>
              <h3>Admin</h3>
              <ul>
                <li>
                  <NavLink to="/admin/materials" end>
                    <MdOutlineWarehouse aria-hidden="true" />
                    Material constructions and grades
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/admin/users" end>
                    <MdOutlineAdminPanelSettings aria-hidden="true" />
                    User Manager
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/admin/verifications" end>
                    <MdOutlineAdminPanelSettings aria-hidden="true" />
                    Guitarist links
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/admin/guitars" end>
                    <MdOutlineSquare aria-hidden="true" />
                    Guitar Manager
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/admin/brands" end>
                    <MdOutlineWarehouse aria-hidden="true" />
                    Brand Manager
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/admin/luthiers" end>
                    <MdOutlineWarehouse aria-hidden="true" />
                    Luthier Manager
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/admin/guitarists" end>
                    <MdOutlinePerson2 aria-hidden="true" />
                    Guitarist Manager
                  </NavLink>
                </li>
              </ul>
            </div>
          )}
        </nav>
      </dialog>
    </>
  );
}
