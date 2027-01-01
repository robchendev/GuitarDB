import { useQuery } from '@tanstack/react-query';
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

const HOMEPAGE_DESCRIPTION = '<TODO>';

const browseLinks = [
  { label: 'Guitars', to: '/guitars' },
  { label: 'Brands', to: '/brands' },
  { label: 'Luthiers', to: '/luthiers' },
  { label: 'Guitarists', to: '/guitarists' },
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

function formatGuitarDisplayName(
  guitarName: string,
  makerName: string | null,
): string {
  if (!makerName) return guitarName;
  return guitarName.toLowerCase().startsWith(makerName.toLowerCase())
    ? guitarName
    : `${makerName} ${guitarName}`;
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
        <p>{HOMEPAGE_DESCRIPTION}</p>
        <nav className={styles.browse} aria-label="Browse database">
          <span className={styles.browseLabel}>Browse:</span>
          <ul className={styles.browseList}>
            {browseLinks.map((link) => (
              <li key={link.to}>
                <Link to={link.to}>{link.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </section>

      <QueryFeedback
        query={home}
        loading={home.data ? '' : 'Loading homepage...'}
      />

      {home.data && (
        <>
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
                className={`${table.scroll} ${styles.tableScroll}`}
                role="group"
                aria-label="Recent changes table"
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
                            <span className={styles.entryGroup}>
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
                                    aria-label={`v${change.version} — ${change.entityName}`}
                                  >
                                    v{change.version}
                                  </Link>
                                ) : (
                                  <span
                                    className={`${styles.version} ${styles.muted}`}
                                  >
                                    v{change.version}
                                  </span>
                                ))}
                            </span>
                          </td>
                          <td>
                            {change.authorUsername ? (
                              <Link
                                to={`/users/${encodeURIComponent(change.authorUsername)}`}
                              >
                                {change.authorUsername}
                              </Link>
                            ) : (
                              <span className={styles.muted}>[deleted]</span>
                            )}
                          </td>
                          <td className={styles.numericCell}>
                            <time dateTime={change.committedAt}>
                              {readableDate(change.committedAt, 'short-month')}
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
                className={`${table.scroll} ${styles.tableScroll}`}
                role="group"
                aria-label="Recent reviews table"
                // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Allow keyboard scrolling on narrow screens.
                tabIndex={0}
              >
                <table
                  className={`${table.base} ${table.directory} ${styles.table} ${styles.reviewTable}`}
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
                    {home.data.recentReviews.map((review) => {
                      const guitarLabel = formatGuitarDisplayName(
                        review.guitarName,
                        review.guitarMakerName,
                      );
                      return (
                        <tr key={`${review.guitarId}-${review.userId}`}>
                          <td className={styles.guitarCell}>
                            <Link to={`/guitars/${review.guitarId}`}>
                              {guitarLabel}
                            </Link>
                            {review.isHidden && (
                              <span className={styles.hiddenNote}>
                                (hidden)
                              </span>
                            )}
                          </td>
                          <td className={styles.excerptCell}>
                            {review.excerpt}
                            {review.hasMore ? '…' : ''}
                            <Link
                              className={styles.reviewLink}
                              to={`/guitars/${review.guitarId}/reviews/${review.userId}`}
                              aria-label={`Read review of ${guitarLabel} by ${review.username ?? 'deleted user'}`}
                            >
                              Read review
                            </Link>
                          </td>
                          <td>
                            {review.username ? (
                              <Link
                                to={`/users/${encodeURIComponent(review.username)}`}
                              >
                                {review.username}
                              </Link>
                            ) : (
                              <span className={styles.muted}>[deleted]</span>
                            )}
                          </td>
                          <td className={styles.numericCell}>
                            <time dateTime={review.updatedAt}>
                              {readableDate(review.updatedAt, 'short-month')}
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
                className={`${table.scroll} ${styles.tableScroll}`}
                role="group"
                aria-label="Recent forum activity table"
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
                      <th scope="col" className={styles.repliesCell}>
                        Replies
                      </th>
                      <th scope="col">Last post</th>
                    </tr>
                  </thead>
                  <tbody>
                    {home.data.recentDiscussions.map((discussion) => {
                      const path = `/forums/threads/${discussion.id}`;
                      const formattedDate = readableDate(
                        discussion.lastPostAt,
                        'short-month',
                      );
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
                          <td className={styles.repliesCell}>
                            {discussion.replyCount}
                          </td>
                          <td className={styles.numericCell}>
                            {discussion.lastAuthorUsername ? (
                              <Link
                                to={`/users/${encodeURIComponent(discussion.lastAuthorUsername)}`}
                              >
                                {discussion.lastAuthorUsername}
                              </Link>
                            ) : (
                              <span className={styles.muted}>[hidden]</span>
                            )}
                            <span aria-hidden="true"> · </span>
                            <Link
                              to={discussionPostPath(
                                path,
                                discussion.lastPostId,
                              )}
                              aria-label={`Last post in ${discussion.title}, ${formattedDate}`}
                            >
                              <time dateTime={discussion.lastPostAt}>
                                {formattedDate}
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
