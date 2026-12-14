import { zodResolver } from '@hookform/resolvers/zod';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router';
import type { z } from 'zod';

import { QueryFeedback } from '@/components/entities/query-feedback';
import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';
import { EntityDetails } from '@/components/ui/details/entity-details';
import table from '@/components/ui/table/table.module.css';
import tabs from '@/components/ui/tabs.module.css';
import { discussionPostPath } from '@/config/paths';
import { readableDate } from '@/utils/dates';

import {
  inboxQuery,
  notificationSettingsQuery,
  notificationSettingsSchema,
  unreadNotificationsQuery,
} from '../api/get-notifications';
import {
  useReadNotification,
  useSaveNotificationSettings,
} from '../api/update-notifications';

import styles from './notification-inbox.module.css';

export function NotificationInbox({ userId }: { userId: number }) {
  const [search] = useSearchParams();
  const view = search.get('view');
  const settings = view === 'settings';
  return (
    <EntityDetails
      title="Notifications"
      navigation={
        <nav className={tabs.tabs} aria-label="Notification views">
          <Link
            to="/notifications"
            aria-current={!settings && view !== 'all' ? 'page' : undefined}
          >
            Unread
          </Link>
          <Link
            to="/notifications?view=all"
            aria-current={view === 'all' ? 'page' : undefined}
          >
            All
          </Link>
          <Link
            to="/notifications?view=settings"
            aria-current={settings ? 'page' : undefined}
          >
            Settings
          </Link>
        </nav>
      }
    >
      {settings ? (
        <Settings userId={userId} />
      ) : (
        <Items userId={userId} unreadOnly={view !== 'all'} />
      )}
    </EntityDetails>
  );
}

function Items({
  userId,
  unreadOnly,
}: {
  userId: number;
  unreadOnly: boolean;
}) {
  const query = useInfiniteQuery(inboxQuery(userId, unreadOnly));
  const unread = useQuery({
    ...unreadNotificationsQuery(userId),
    refetchInterval: false,
  });
  const read = useReadNotification(userId);
  const items = query.data?.pages.flatMap((page) => page.items);
  return (
    <>
      <QueryFeedback
        query={query}
        {...(query.isPending && { loading: 'Loading notifications…' })}
      />
      {(unread.data || items?.some((item) => !item.readAt)) && (
        <div className={styles.inboxActions}>
          <button
            className={actions.secondary}
            type="button"
            disabled={read.isPending}
            onClick={() => read.mutate('all')}
          >
            Mark all as read
          </button>
        </div>
      )}
      {items?.length === 0 && (
        <p className={styles.empty}>
          {unreadOnly ? 'No unread notifications.' : 'No notifications yet.'}
        </p>
      )}
      {items && items.length > 0 && (
        <div
          className={`${table.scroll} ${styles.entries}`}
          role="region"
          aria-label="Notification list"
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Allow keyboard scrolling on narrow screens.
          tabIndex={0}
        >
          <table className={`${table.base} ${table.directory}`}>
            <thead>
              <tr>
                <th scope="col">Type</th>
                <th scope="col">Notification</th>
                <th scope="col">Date</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const path =
                  item.threadId !== null
                    ? `/forums/threads/${item.threadId}`
                    : `/guitars/${item.guitarId}/reviews/${item.reviewAuthorId}`;
                return (
                  <tr key={item.id} data-unread={!item.readAt || undefined}>
                    <td>
                      {item.mentioned && <div>Mention</div>}
                      {item.replied && <div>Post mention</div>}
                      {item.reviewCommented && <div>Review comment</div>}
                      {item.followed && <div>Followed discussion</div>}
                    </td>
                    <td>
                      <Link
                        className={styles.notificationLink}
                        to={discussionPostPath(path, item.postId)}
                        onClick={() => {
                          if (!item.readAt) read.mutate(item.id);
                        }}
                      >
                        {item.threadTitle ?? 'Guitar review'}
                      </Link>
                    </td>
                    <td>
                      <time dateTime={item.createdAt}>
                        {readableDate(item.createdAt, 'compact')}
                      </time>
                    </td>
                    <td>
                      {!item.readAt && (
                        <button
                          className={actions.secondary}
                          type="button"
                          disabled={read.isPending}
                          onClick={() => read.mutate(item.id)}
                        >
                          Mark as read
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {query.hasNextPage && (
        <div className={styles.inboxActions}>
          <button
            className={actions.secondary}
            type="button"
            disabled={query.isFetching}
            onClick={() => void query.fetchNextPage()}
          >
            {query.isFetchingNextPage ? 'Loading…' : 'Load more'}
          </button>
        </div>
      )}
      {read.error && <ErrorPanel error={read.error} />}
    </>
  );
}

function Settings({ userId }: { userId: number }) {
  const query = useQuery(notificationSettingsQuery(userId));
  const save = useSaveNotificationSettings(userId);
  const { handleSubmit, register, formState } = useForm<
    z.infer<typeof notificationSettingsSchema>
  >({
    resolver: zodResolver(notificationSettingsSchema),
    ...(query.data && { values: query.data }),
  });

  return (
    <>
      <QueryFeedback query={query} loading="Loading notification settings…" />
      {query.data && (
        <form
          onSubmit={(event) => {
            void handleSubmit((input) => save.mutate(input))(event);
          }}
        >
          <div>
            <label>
              <input
                {...register('mentions')}
                type="checkbox"
                disabled={save.isPending}
              />{' '}
              Notify me when someone mentions me
            </label>
          </div>
          <div>
            <label>
              <input
                {...register('replies')}
                type="checkbox"
                disabled={save.isPending}
              />{' '}
              Notify me when someone replies to my post
            </label>
          </div>
          <div>
            <label>
              <input
                {...register('reviewComments')}
                type="checkbox"
                disabled={save.isPending}
              />{' '}
              Notify me when someone comments on my review
            </label>
          </div>
          <button
            className={actions.secondary}
            type="submit"
            disabled={!formState.isDirty || save.isPending}
          >
            Save settings
          </button>
          {save.isSuccess && !formState.isDirty && (
            <p role="status">Settings saved.</p>
          )}
        </form>
      )}
      {save.error && <ErrorPanel error={save.error} />}
    </>
  );
}
