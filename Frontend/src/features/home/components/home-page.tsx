import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';

import { QueryFeedback } from '@/components/entities/query-feedback';
import table from '@/components/ui/table/table.module.css';
import { discussionPostPath } from '@/config/paths';
import { useAuth } from '@/lib/auth';
import { readableDate, relativeDate } from '@/utils/dates';
import { canModerate } from '@/utils/roles';

import { homeQuery } from '../api/get-home';
import { HOMEPAGE_DESCRIPTION } from '../config/home-copy';
import type { HomeChange } from '../types/home';

import styles from './home-page.module.css';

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
                      return (
                        <tr key={change.revisionId}>
                          <td>{change.entityType}</td>
                          <td className={styles.wrapCell}>
                            {entityUrl ? (
                              <Link to={entityUrl}>{change.entityName}</Link>
                            ) : (
                              <span>{change.entityName}</span>
                            )}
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
                            <time
                              dateTime={change.committedAt}
                              title={readableDate(
                                change.committedAt,
                                'short-month',
                              )}
                            >
                              {relativeDate(change.committedAt)}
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
                            <time
                              dateTime={review.updatedAt}
                              title={readableDate(
                                review.updatedAt,
                                'short-month',
                              )}
                            >
                              {relativeDate(review.updatedAt)}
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
                  className={`${table.base} ${table.directory} ${styles.table} ${styles.forumTable}`}
                >
                  <thead>
                    <tr>
                      <th scope="col" className={styles.forumTopicHeader}>
                        Topic
                      </th>
                      <th scope="col" className={styles.forumTimeHeader}>
                        Last post
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {home.data.recentDiscussions.map((discussion) => {
                      const path = `/forums/threads/${discussion.id}`;
                      const relativeLastPost = relativeDate(
                        discussion.lastPostAt,
                      );
                      const fullLastPost = readableDate(
                        discussion.lastPostAt,
                        'short-month',
                      );
                      return (
                        <tr key={discussion.id}>
                          <td className={styles.forumTopicCell}>
                            <div className={styles.forumTopicRow}>
                              <span className={styles.forumTopicMain}>
                                <Link
                                  to={path}
                                  className={styles.forumTopicLink}
                                  title={discussion.title}
                                >
                                  {discussion.title}
                                </Link>
                                {discussion.isHidden && (
                                  <span className={styles.hiddenNote}>
                                    (hidden)
                                  </span>
                                )}
                              </span>
                              <span className={styles.forumByline}>
                                <span className={styles.muted}>by </span>
                                {discussion.lastAuthorUsername ? (
                                  <Link
                                    to={`/users/${encodeURIComponent(discussion.lastAuthorUsername)}`}
                                    className={styles.forumAuthorLink}
                                    title={discussion.lastAuthorUsername}
                                  >
                                    {discussion.lastAuthorUsername}
                                  </Link>
                                ) : (
                                  <span className={styles.muted}>
                                    [deleted]
                                  </span>
                                )}
                              </span>
                            </div>
                          </td>
                          <td
                            className={`${styles.numericCell} ${styles.forumTimeCell}`}
                          >
                            <Link
                              to={discussionPostPath(
                                path,
                                discussion.lastPostId,
                              )}
                              aria-label={`Last post in ${discussion.title}, ${relativeLastPost}`}
                            >
                              <time
                                dateTime={discussion.lastPostAt}
                                title={fullLastPost}
                              >
                                {relativeLastPost}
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
