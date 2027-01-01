import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { json, requestUrl } from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import { HomePage } from './home-page';

it('renders recent forum activity, reviews, and changes with destination links', async () => {
  vi.mocked(fetch).mockImplementation((input) => {
    const path = new URL(requestUrl(input)).pathname;
    if (path === '/api/home') {
      return Promise.resolve(
        json({
          recentChanges: [
            {
              revisionId: 104,
              parentRevisionId: 103,
              entityType: 'Guitar',
              entityId: 42,
              entityName: 'Fender Jazzmaster',
              version: 5,
              authorUsername: 'kento',
              committedAt: '2026-12-31T20:15:00Z',
            },
          ],
          recentReviews: [
            {
              guitarId: 18,
              guitarName: 'Pacifica 612VIIFM',
              guitarMakerName: 'Yamaha',
              userId: 7,
              username: 'clara',
              excerpt: 'Balanced midrange with usable coil split',
              hasMore: true,
              updatedAt: '2026-12-31T19:40:00Z',
              isHidden: null,
            },
          ],
          recentDiscussions: [
            {
              id: 12,
              title: 'How should we classify hybrid nylon-electric guitars?',
              boards: ['general', 'guitars'],
              isHidden: false,
              replyCount: 4,
              lastPostId: 88,
              lastAuthorUsername: 'mika',
              lastPostAt: '2026-12-31T19:00:00Z',
            },
          ],
        }),
      );
    }
    throw new Error(`Unexpected request: ${path}`);
  });

  renderRoute(<HomePage />);

  expect(
    await screen.findByRole('link', {
      name: 'How should we classify hybrid nylon-electric guitars?',
    }),
  ).toHaveAttribute('href', '/forums/threads/12');
  expect(screen.getByText('General, Guitars')).toBeVisible();
  expect(screen.getByText('4')).toBeVisible();
  expect(
    screen.getByRole('link', { name: 'Yamaha Pacifica 612VIIFM' }),
  ).toHaveAttribute('href', '/guitars/18');
  expect(
    screen.getByRole('link', {
      name: 'Read review of Yamaha Pacifica 612VIIFM by clara',
    }),
  ).toHaveAttribute('href', '/guitars/18/reviews/7');
  expect(
    screen.getByText(/Balanced midrange with usable coil split…/),
  ).toBeVisible();
  expect(
    screen.getByRole('link', { name: 'Fender Jazzmaster' }),
  ).toHaveAttribute('href', '/guitars/42');
  expect(
    screen.getByRole('link', { name: 'v5 — Fender Jazzmaster' }),
  ).toHaveAttribute('href', '/guitars/42/revisions/104/103');
});

it('shows empty states for all three feeds when no activity exists', async () => {
  vi.mocked(fetch).mockResolvedValue(
    json({ recentChanges: [], recentReviews: [], recentDiscussions: [] }),
  );

  renderRoute(<HomePage />);

  expect(await screen.findByText('No forum discussions yet.')).toBeVisible();
  expect(screen.getByText('No reviews yet.')).toBeVisible();
  expect(screen.getByText('No recent changes yet.')).toBeVisible();
  expect(screen.getByRole('link', { name: 'Guitars' })).toHaveAttribute(
    'href',
    '/guitars',
  );
});

it('shows an error panel and recovers when retrying', async () => {
  let attempts = 0;
  vi.mocked(fetch).mockImplementation(() => {
    attempts += 1;
    if (attempts === 1) {
      return Promise.resolve(json({ message: 'Server unavailable' }, 500));
    }
    return Promise.resolve(
      json({ recentChanges: [], recentReviews: [], recentDiscussions: [] }),
    );
  });

  const user = userEvent.setup();
  renderRoute(<HomePage />);

  expect(await screen.findByRole('alert')).toBeVisible();
  await user.click(screen.getByRole('button', { name: /try again/i }));
  expect(await screen.findByText('No recent changes yet.')).toBeVisible();
});
