import { act, screen } from '@testing-library/react';
import { it, expect, vi } from 'vitest';

import { discussionQuery } from '@/features/forums/api/get-discussion';
import { Discussion } from '@/features/forums/components/discussion';
import { NotificationInbox } from '@/features/notifications/components/notification-inbox';
import { queryClient } from '@/lib/react-query';
import { setCurrentUser } from '@/stores/session';
import { json, requestUrl, sessionUser } from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import Shell from './root';

it('focuses the linked post when reopening a cached discussion', async () => {
  const target = 'forums/threads/1';
  const endpoint = `${target}/posts`;
  const path = '/forums/threads/1?post=7#post-7';
  const discussion = {
    page: 1,
    totalPages: 1,
    totalCount: 1,
    canReply: false,
    canModerate: false,
    isFollowing: false,
    posts: [
      {
        id: 7,
        number: 1,
        authorId: null,
        authorName: null,
        body: 'Linked post',
        createdAt: '2026-12-14T01:00:00Z',
        editedAt: null,
        isHidden: false,
        replyToId: null,
        replyToNumber: null,
        mentions: [],
      },
    ],
  };
  vi.mocked(fetch).mockImplementation((input) => {
    if (new URL(requestUrl(input)).pathname !== `/api/${endpoint}`)
      throw new Error('Unexpected discussion request');
    return Promise.resolve(json(discussion));
  });
  queryClient.setQueryData(
    discussionQuery(['forum-posts'], endpoint, 1, 7, null, false).queryKey,
    discussion,
  );
  const { router } = renderRoute(<p>Boards</p>, '/forums', '/forums', [
    {
      element: <Shell />,
      children: [
        {
          path: '/forums/threads/:id',
          element: <Discussion target={target} />,
        },
      ],
    },
  ]);
  for (let visit = 0; visit < 2; visit += 1) {
    await act(() => router.navigate(path));
    expect(screen.getByText('Linked post').closest('article')).toHaveFocus();
    await act(() => router.navigate('/forums'));
  }
});

it('refreshes an open inbox while the unread flag stays true', async () => {
  vi.useFakeTimers();
  setCurrentUser(sessionUser());
  const titles = ['First reply'];
  vi.mocked(fetch).mockImplementation((input) => {
    const path = new URL(requestUrl(input)).pathname;
    if (path === '/api/notifications/unread')
      return Promise.resolve(json(true));
    if (path !== '/api/notifications')
      throw new Error(`Unexpected request: ${path}`);
    return Promise.resolve(
      json({
        items: titles.map((threadTitle, index) => ({
          id: index + 1,
          postId: index + 1,
          threadId: 1,
          threadTitle,
          replied: true,
          mentioned: false,
          followed: false,
          reviewCommented: false,
          createdAt: '2026-12-14T01:00:00Z',
          readAt: null,
          guitarId: null,
          reviewAuthorId: null,
        })),
        nextCursor: null,
      }),
    );
  });
  renderRoute(<NotificationInbox userId={1} />, '/notifications');
  await act(() => vi.advanceTimersByTimeAsync(100));
  expect(screen.getByRole('link', { name: 'First reply' })).toBeVisible();
  titles.push('New reply');
  await act(() => vi.advanceTimersByTimeAsync(60_100));
  expect(screen.getByRole('link', { name: 'New reply' })).toHaveAttribute(
    'href',
    '/forums/threads/1?post=2#post-2',
  );
});
