import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Outlet } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import { setCurrentUser } from '@/stores/session';
import {
  deferred,
  json,
  page,
  requestUrl,
  revision,
  sessionUser,
} from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import type { Member } from '../types/user';

import { UserHistory } from './user-history';

const owner: Member = { id: 1, username: 'Author' };
const row = {
  ...revision,
  entityType: 'Guitar',
  entityName: 'Test guitar',
  entityId: 7,
};

function history(path = '/users/Author/revisions', member = owner) {
  return renderRoute(<p>Missing route</p>, path, '*', [
    {
      path: '/users/:username',
      element: <Outlet context={member} />,
      children: [
        { path: 'revisions', element: <UserHistory contributions={false} /> },
        { path: 'contributions', element: <UserHistory contributions /> },
      ],
    },
    { path: '/signin', element: <h1>Sign in</h1> },
  ]);
}

describe('user revision histories', () => {
  it('redirects signed-out visitors to sign-in while preserving the requested history', async () => {
    const { router } = history('/users/Author/revisions?status=2');
    expect(
      await screen.findByRole('heading', { name: 'Sign in' }),
    ).toBeVisible();
    expect(
      new URLSearchParams(router.state.location.search).get('redirectUrl'),
    ).toBe('/users/Author/revisions?status=2');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('explains why another member cannot open private revisions without requesting them', async () => {
    setCurrentUser(sessionUser());
    history('/users/Other/revisions', { id: 2, username: 'Other' });
    expect(
      await screen.findByText(
        'Error: You can only view your own My Revisions page.',
      ),
    ).toBeVisible();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('loads public contributions without signing in or requesting private statuses', async () => {
    vi.mocked(fetch).mockResolvedValue(
      page([{ ...row, status: 'Committed', version: 1 }]),
    );
    history('/users/Other/contributions?status=Pending', {
      id: 2,
      username: 'Other',
    });
    expect(await screen.findByRole('link', { name: 'r11' })).toHaveAttribute(
      'href',
      '/guitars/7/revisions/11',
    );
    expect(
      screen.getByRole('heading', { name: 'Contribution History: Other' }),
    ).toBeVisible();
    expect(
      screen.queryByRole('group', { name: 'statuses' }),
    ).not.toBeInTheDocument();
    const request = vi.mocked(fetch).mock.calls[0];
    const url = new URL(requestUrl(request?.[0]));
    expect(url.pathname).toBe('/api/revisions/committed/2');
    expect(url.searchParams.has('status')).toBe(false);
    expect(new Headers(request?.[1]?.headers).has('Authorization')).toBe(false);
  });

  it('lets the user correct an invalid status URL and requery only valid selected statuses', async () => {
    setCurrentUser(sessionUser());
    vi.mocked(fetch).mockResolvedValue(page([row]));
    const user = userEvent.setup();
    const { router } = history('/users/Author/revisions?p=3&status=999');
    expect(
      await screen.findByText(
        'Error: Invalid revision status in the URL. Choose statuses and requery.',
      ),
    ).toBeVisible();
    expect(fetch).not.toHaveBeenCalled();
    await user.click(screen.getByRole('checkbox', { name: 'Pending' }));
    await user.click(screen.getByRole('button', { name: 'Requery' }));
    expect(await screen.findByRole('link', { name: 'r11' })).toBeVisible();
    const applied = new URLSearchParams(router.state.location.search);
    expect(applied.get('status')).toBe('2');
    expect(applied.get('p')).toBe('1');
    const request = vi.mocked(fetch).mock.calls[0];
    const url = new URL(requestUrl(request?.[0]));
    expect(url.searchParams.get('status')).toBe('2');
    expect(
      screen.queryByText(/Invalid revision status in the URL/),
    ).not.toBeInTheDocument();
  });

  it('creates valid revision links while keeping deleted and unsupported entities unlinked', async () => {
    setCurrentUser(sessionUser());
    vi.mocked(fetch).mockResolvedValue(
      page([
        {
          ...row,
          id: 11,
          parentRevisionId: 10,
          version: 2,
          status: 'Committed',
        },
        { ...row, id: 12, entityId: null, status: 'Committed' },
        { ...row, id: 13, entityId: null },
        { ...row, id: 14, entityType: 'Luthier' },
        {
          ...row,
          id: 15,
          entityType: 'Brand',
          parentRevisionId: 10,
          status: 'Committed',
          version: 2,
        },
        { ...row, id: 16, entityType: 'Brand', entityId: null },
        {
          ...row,
          id: 17,
          entityType: 'Brand',
          entityId: null,
          status: 'Committed',
        },
      ]),
    );
    history();
    expect(await screen.findByRole('link', { name: 'r11' })).toHaveAttribute(
      'href',
      '/guitars/7/revisions/11/10',
    );
    expect(screen.getByRole('link', { name: 'r13' })).toHaveAttribute(
      'href',
      '/guitars/new/revisions/13',
    );
    expect(screen.getByText('r12 (guitar deleted)')).toBeVisible();
    expect(screen.getByRole('link', { name: 'r14' })).toHaveAttribute(
      'href',
      '/luthiers/7/revisions/14',
    );
    expect(screen.getByRole('link', { name: 'r15' })).toHaveAttribute(
      'href',
      '/brands/7/revisions/15/10',
    );
    expect(screen.getByRole('link', { name: 'r16' })).toHaveAttribute(
      'href',
      '/brands/new/revisions/16',
    );
    expect(screen.getByText('r17 (brand deleted)')).toBeVisible();
    expect(screen.queryByRole('link', { name: 'r12' })).not.toBeInTheDocument();
  });

  it('updates URL paging and renders the new page rather than retaining old rows', async () => {
    setCurrentUser(sessionUser());
    vi.mocked(fetch)
      .mockResolvedValueOnce(page([row], 1, 20, 21))
      .mockResolvedValueOnce(page([{ ...row, id: 12 }], 2, 20, 21));
    const user = userEvent.setup();
    const { router } = history();
    expect(await screen.findByRole('link', { name: 'r11' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: /Next/ }));
    expect(await screen.findByRole('link', { name: 'r12' })).toBeVisible();
    expect(new URLSearchParams(router.state.location.search).get('p')).toBe(
      '2',
    );
    expect(screen.queryByRole('link', { name: 'r11' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Next/ })).toBeDisabled();
  });

  it('renders loading, actionable failure and an empty successful retry', async () => {
    setCurrentUser(sessionUser());
    const pending = deferred<Response>();
    vi.mocked(fetch)
      .mockReturnValueOnce(pending.promise)
      .mockResolvedValueOnce(page([]));
    const user = userEvent.setup();
    history();
    expect(await screen.findByText('Loading revisions...')).toBeVisible();
    pending.resolve(json('Unavailable', 503));
    expect(
      await screen.findByRole('button', { name: 'Try again' }),
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('No revisions found!')).toBeVisible();
    await waitFor(() =>
      expect(
        screen.queryByText('Loading revisions...'),
      ).not.toBeInTheDocument(),
    );
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
