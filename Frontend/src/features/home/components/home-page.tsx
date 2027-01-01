import { useQuery } from '@tanstack/react-query';
import { Fragment } from 'react';
import { Link } from 'react-router';

import { QueryFeedback } from '@/components/entities/query-feedback';
import table from '@/components/ui/table/table.module.css';
import {
  brandRevisionPath,
  discussionPostPath,
  guitaristRevisionPath,
  luthierRevisionPath,
  pickupRevisionPath,
  revisionPath,
  stringSetRevisionPath,
  tunerMachineHeadRevisionPath,
} from '@/config/paths';
import { useAuth } from '@/lib/auth';
import { readableDate } from '@/utils/dates';
import { canModerate } from '@/utils/roles';

import { homeQuery } from '../api/get-home';
import type { HomeChange } from '../types/home';

import styles from './home-page.module.css';

const browseLinks = [
  { label: 'Guitars', to: '/guitars' },
  { label: 'Brands', to: '/brands' },
  { label: 'Luthiers', to: '/luthiers' },
  { label: 'Guitarists', to: '/guitarists' },
  { label: 'Materials', to: '/materials' },
  { label: 'Pickups', to: '/pickups' },
  { label: 'String sets', to: '/string-sets' },
  { label: 'Tuners', to: '/tuner-machine-heads' },
  { label: 'Tutorials', to: '/tutorials' },
  { label: 'Forums', to: '/forums' },
] as const;

const boardLabels: Record<string, string> = {
  general: 'General',
  guitars: 'Guitars',
  site: 'GuitarDB',
};

function changeEntityPath(change: HomeChange): string | null {
  if (change.entityId === null) return null;
  switch (change.entityType) {
    case 'Guitar':
      return `/guitars/${change.entityId}`;
    case 'Brand':
      return `/brands/${change.entityId}`;
    case 'Luthier':
      return `/luthiers/${change.entityId}`;
    case 'Guitarist':
      return `/guitarists/${change.entityId}`;
    case 'Pickup':
      return `/pickups/${change.entityId}`;
    case 'String set':
      return `/string-sets/${change.entityId}`;
    case 'Tuner machine head':
      return `/tuner-machine-heads/${change.entityId}`;
    case 'Tutorial':
      return `/tutorials/${change.entityId}`;
    default:
      return null;
  }
}

function changeRevisionPath(change: HomeChange): string | null {
  if (change.entityId === null) return null;
  const suffix = change.parentRevisionId ? `/${change.parentRevisionId}` : '';
  switch (change.entityType) {
    case 'Guitar':
      return `${revisionPath({ guitarId: change.entityId, id: change.revisionId })}${suffix}`;
    case 'Brand':
      return `${brandRevisionPath({ brandId: change.entityId, id: change.revisionId })}${suffix}`;
    case 'Luthier':
      return `${luthierRevisionPath({ luthierId: change.entityId, id: change.revisionId })}${suffix}`;
    case 'Guitarist':
      return `${guitaristRevisionPath({ guitaristId: change.entityId, id: change.revisionId })}${suffix}`;
    case 'Pickup':
      return `${pickupRevisionPath({ pickupId: change.entityId, id: change.revisionId })}${suffix}`;
    case 'String set':
      return `${stringSetRevisionPath({ stringSetId: change.entityId, id: change.revisionId })}${suffix}`;
    case 'Tuner machine head':
      return `${tunerMachineHeadRevisionPath({ tunerMachineHeadId: change.entityId, id: change.revisionId })}${suffix}`;
    case 'Tutorial':
      return `/tutorials/${change.entityId}/revisions/${change.revisionId}${suffix}`;
    default:
      return null;
  }
}

function formatBoardLabel(boardId: string): string {
  return boardLabels[boardId] ?? boardId;
}

export function HomePage() {
  const { roles } = useAuth();
  const home = useQuery(homeQuery(canModerate(roles)));

  return (
    <div className={styles.page}>
      <section className={styles.intro} aria-labelledby="welcome-heading">
        <h1 id="welcome-heading" data-document-title="The Guitar Database">
          Welcome to GuitarDB
        </h1>
        <p>
          GuitarDB aims to be a wiki-style database for looking up guitars,
          brands, luthiers, guitarists, and components (materials, pickups,
          string sets, and tuners). Anyone can add missing entries, submit
          edits, write reviews, or join forums and tutorials to help grow the
          database.
        </p>
        <nav className={styles.browse} aria-label="Browse database">
          <span className={styles.browseLabel}>Browse:</span>
          {browseLinks.map((link, index) => (
            <Fragment key={link.to}>
              {index > 0 && (
                <span className={styles.separator} aria-hidden="true">
                  ·
                </span>
              )}
              <Link to={link.to}>{link.label}</Link>
            </Fragment>
          ))}
        </nav>
      </section>

      <QueryFeedback query={home} loading="Loading homepage..." />

      {home.data && (
        <>
          <div className={styles.sectionGrid}>
            <section
              className={styles.section}
              aria-labelledby="recent-changes-heading"
            >
              <div className={styles.sectionHeader}>
                <h2 id="recent-changes-heading">Recent changes</h2>
                <Link to="/recent-changes">All changes</Link>
              </div>
              {home.data.recentChanges.length === 0 ? (
                <p className={styles.empty}>No recent changes yet.</p>
              ) : (
                <div
                  className={table.scroll}
                  role="region"
                  aria-label="Recent changes"
                  // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Allow keyboard scrolling on narrow screens.
                  tabIndex={0}
                >
                  <table
                    className={`${table.base} ${table.directory} ${styles.table}`}
                  >
                    <thead>
                      <tr>
                        <th scope="col">Type</th>
                        <th scope="col">Entry</th>
                        <th scope="col">Author</th>
                        <th scope="col">Published</th>
                      </tr>
                    </thead>
                    <tbody>
                      {home.data.recentChanges.map((change) => {
                        const entityUrl = changeEntityPath(change);
                        const revisionUrl = changeRevisionPath(change);
                        return (
                          <tr key={change.revisionId}>
                            <td>{change.entityType}</td>
                            <td className={styles.wrapCell}>
                              {entityUrl ? (
                                <Link to={entityUrl}>{change.entityName}</Link>
                              ) : (
                                <span>{change.entityName}</span>
                              )}
                              {change.version !== null &&
                                (revisionUrl ? (
                                  <Link
                                    className={styles.version}
                                    to={revisionUrl}
                                  >
                                    v{change.version}
                                  </Link>
                                ) : (
                                  <span className={styles.version}>
                                    v{change.version}
                                  </span>
                                ))}
                            </td>
                            <td>
                              {change.authorUsername ? (
                                <Link
                                  to={`/users/${encodeURIComponent(change.authorUsername)}`}
                                >
                                  {change.authorUsername}
                                </Link>
                              ) : (
                                '[deleted]'
                              )}
                            </td>
                            <td>
                              <time dateTime={change.committedAt}>
                                {readableDate(
                                  change.committedAt,
                                  'short-month',
                                )}
                              </time>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section
              className={styles.section}
              aria-labelledby="recent-reviews-heading"
            >
              <div className={styles.sectionHeader}>
                <h2 id="recent-reviews-heading">Recent reviews</h2>
              </div>
              {home.data.recentReviews.length === 0 ? (
                <p className={styles.empty}>No reviews yet.</p>
              ) : (
                <div
                  className={table.scroll}
                  role="region"
                  aria-label="Recent reviews"
                  // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Allow keyboard scrolling on narrow screens.
                  tabIndex={0}
                >
                  <table
                    className={`${table.base} ${table.directory} ${styles.table}`}
                  >
                    <thead>
                      <tr>
                        <th scope="col">Guitar</th>
                        <th scope="col">Excerpt</th>
                        <th scope="col">Author</th>
                        <th scope="col">Updated</th>
                      </tr>
                    </thead>
                    <tbody>
                      {home.data.recentReviews.map((review) => (
                        <tr key={`${review.guitarId}-${review.userId}`}>
                          <td className={styles.wrapCell}>
                            <Link
                              to={`/guitars/${review.guitarId}/reviews/${review.userId}`}
                            >
                              {review.guitarName}
                            </Link>
                            {review.isHidden && (
                              <span className={styles.hiddenNote}>
                                (hidden)
                              </span>
                            )}
                          </td>
                          <td className={styles.wrapCell}>
                            {review.excerpt}
                            {review.hasMore ? '…' : ''}
                          </td>
                          <td>
                            {review.username ? (
                              <Link
                                to={`/users/${encodeURIComponent(review.username)}`}
                              >
                                {review.username}
                              </Link>
                            ) : (
                              '[deleted]'
                            )}
                          </td>
                          <td>
                            <time dateTime={review.updatedAt}>
                              {readableDate(review.updatedAt, 'short-month')}
                            </time>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>

          <section
            className={styles.section}
            aria-labelledby="recent-forums-heading"
          >
            <div className={styles.sectionHeader}>
              <h2 id="recent-forums-heading">Recent forum activity</h2>
              <Link to="/forums">All forums</Link>
            </div>
            {home.data.recentDiscussions.length === 0 ? (
              <p className={styles.empty}>No forum discussions yet.</p>
            ) : (
              <div
                className={table.scroll}
                role="region"
                aria-label="Recent forum activity"
                // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Allow keyboard scrolling on narrow screens.
                tabIndex={0}
              >
                <table
                  className={`${table.base} ${table.directory} ${styles.table}`}
                >
                  <thead>
                    <tr>
                      <th scope="col">Board</th>
                      <th scope="col">Topic</th>
                      <th scope="col">Replies</th>
                      <th scope="col">Last post</th>
                    </tr>
                  </thead>
                  <tbody>
                    {home.data.recentDiscussions.map((discussion) => {
                      const path = `/forums/threads/${discussion.id}`;
                      return (
                        <tr key={discussion.id}>
                          <td>
                            {discussion.boards.map(formatBoardLabel).join(', ')}
                          </td>
                          <td className={styles.wrapCell}>
                            <Link to={path}>{discussion.title}</Link>
                            {discussion.isHidden && (
                              <span className={styles.hiddenNote}>
                                (hidden)
                              </span>
                            )}
                          </td>
                          <td>{discussion.replyCount}</td>
                          <td>
                            {discussion.lastAuthorUsername ? (
                              <>
                                <Link
                                  to={`/users/${encodeURIComponent(discussion.lastAuthorUsername)}`}
                                >
                                  {discussion.lastAuthorUsername}
                                </Link>
                                {' · '}
                              </>
                            ) : (
                              '[hidden] · '
                            )}
                            <Link
                              to={discussionPostPath(
                                path,
                                discussion.lastPostId,
                              )}
                            >
                              <time dateTime={discussion.lastPostAt}>
                                {readableDate(
                                  discussion.lastPostAt,
                                  'short-month',
                                )}
                              </time>
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
