import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { page, requestUrl } from '@/testing/fixtures';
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
  const fetch = vi
    .mocked(globalThis.fetch)
    .mockResolvedValue(page([{ ...change, createdBy: null }]));
  const user = userEvent.setup();
  renderRoute(<RecentChanges />, '/recent-changes', '/recent-changes', [
    { path: '/brands/7/revisions/21/20', element: <p>Published comparison</p> },
  ]);
  expect(await screen.findByText('Published brand')).toBeVisible();
  expect(screen.getByText('[deleted]')).toBeVisible();
  await user.click(screen.getByRole('link', { name: 'r21' }));
  expect(await screen.findByText('Published comparison')).toBeVisible();
  expect(requestUrl(fetch.mock.calls[0]?.[0])).toContain(
    '/api/revisions/recent?page=1',
  );
});
