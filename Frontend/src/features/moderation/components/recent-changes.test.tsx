import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { setCurrentUser } from '@/stores/session';
import {
  json,
  page,
  requestBody,
  requestUrl,
  sessionUser,
} from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import { RecentChanges } from './recent-changes';

const change = {
  id: 21,
  entityId: 7,
  entityType: 'Brand',
  entityName: 'Published brand',
  status: 'Committed',
  version: 2,
  parentRevisionId: 20,
  rowVersion: 99,
  comment: 'Correct the country',
  createdBy: 'Author',
  updatedBy: 'Author',
  createdAt: '2026-12-01T10:00:00Z',
  updatedAt: '2026-12-01T10:00:00Z',
};

it('lets anonymous readers open a published comparison from Recent changes', async () => {
  const fetch = vi.mocked(globalThis.fetch).mockResolvedValue(page([change]));
  const user = userEvent.setup();
  renderRoute(<RecentChanges />, '/recent-changes', '/recent-changes', [
    { path: '/brands/7/revisions/21/20', element: <p>Published comparison</p> },
  ]);
  expect(await screen.findByText('Published brand')).toBeVisible();
  await user.click(screen.getByRole('link', { name: 'r21' }));
  expect(await screen.findByText('Published comparison')).toBeVisible();
  expect(requestUrl(fetch.mock.calls[0]?.[0])).toContain(
    '/api/revisions/recent?page=1',
  );
});

it('filters unreviewed revisions and marks one reviewed using its loaded concurrency token', async () => {
  setCurrentUser(sessionUser(['Moderator']));
  let reviewed = false;
  const fetch = vi
    .mocked(globalThis.fetch)
    .mockImplementation((input, options) => {
      const url = new URL(requestUrl(input));
      if (options?.method === 'POST') {
        expect(url.pathname).toBe('/api/revisions/21/reviewed');
        expect(requestBody(options)).toEqual({ rowVersion: 99 });
        reviewed = true;
        return Promise.resolve(json(21));
      }
      return Promise.resolve(
        page(
          reviewed && url.searchParams.get('reviewed') === 'false'
            ? []
            : [change],
        ),
      );
    });
  const user = userEvent.setup();
  renderRoute(<RecentChanges />, '/recent-changes', '/recent-changes');
  await screen.findByRole('link', { name: 'r21' });
  await user.click(screen.getByRole('checkbox', { name: 'Unreviewed only' }));
  await waitFor(() =>
    expect(
      fetch.mock.calls.some(([input]) =>
        requestUrl(input).includes('reviewed=false'),
      ),
    ).toBe(true),
  );
  await user.click(
    screen.getByRole('button', { name: 'Mark revision 21 reviewed' }),
  );
  expect(await screen.findByText('No published changes found.')).toBeVisible();
  expect(reviewed).toBe(true);
});
