import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { setCurrentUser } from '@/stores/session';
import { json, page, requestUrl, sessionUser } from '@/testing/fixtures';

import { AppProvider } from '../../provider';
import { AppRouter } from '../../router';

function renderApp(path: string) {
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  act(() => {
    window.history.pushState(null, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  render(
    <AppProvider>
      <AppRouter />
    </AppProvider>,
  );
}

describe.each([
  { label: 'Brand', entityType: 'brands' },
  { label: 'Luthier', entityType: 'luthiers' },
  { label: 'Guitarist', entityType: 'guitarists' },
])('$label manager', ({ label, entityType }) => {
  it('opens from admin navigation, searches and pages, then handles a deletion conflict and refreshes the list on success', async () => {
    const admin = sessionUser(['Admin']);
    setCurrentUser(admin);
    const record = {
      id: 7,
      name: `Workshop ${label}`,
      description: null,
      country: null,
      hasGuitars: false,
      websites: [],
    };
    let deletions = 0;
    const listRequests: URL[] = [];
    vi.mocked(fetch).mockImplementation((input, options) => {
      const url = new URL(requestUrl(input));
      const path = url.pathname.replace(/\/$/, '');
      if (path === '/api/notifications/unread')
        return Promise.resolve(json(false));
      if (path === '/api/guitars') return Promise.resolve(page([]));
      if (path === `/api/${entityType}/7` && options?.method === 'DELETE') {
        expect(new Headers(options.headers).get('Authorization')).toBe(
          `Bearer ${admin.token}`,
        );
        deletions += 1;
        return Promise.resolve(
          deletions === 1
            ? json(`Other entries reference this ${label.toLowerCase()}.`, 409)
            : json(null),
        );
      }
      if (path === `/api/${entityType}`) {
        listRequests.push(url);
        return Promise.resolve(
          page(
            deletions === 2 ? [] : [record],
            Number(url.searchParams.get('page')),
            Number(url.searchParams.get('pageSize')),
            deletions === 2 ? 0 : 30,
          ),
        );
      }
      throw new Error(`Unexpected request: ${options?.method ?? 'GET'} ${url}`);
    });
    const user = userEvent.setup();
    renderApp('/guitars');
    await user.click(
      await screen.findByRole('button', { name: 'Open navigation' }),
    );
    const managerLink = screen.getByRole('link', {
      name: `${label} Manager`,
    });
    expect(managerLink).toHaveAttribute('href', `/admin/${entityType}`);
    await user.click(managerLink);
    expect(
      await screen.findByRole('heading', { name: `${label} Manager` }),
    ).toBeVisible();
    expect(
      await screen.findByRole('link', { name: record.name }),
    ).toHaveAttribute('href', `/${entityType}/7`);
    expect(
      screen.getAllByRole('columnheader').map((cell) => cell.textContent),
    ).toEqual(['ID', 'Name', 'Actions']);

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Workshop');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() =>
      expect(listRequests.at(-1)?.searchParams.get('name')).toBe('Workshop'),
    );
    const next = await screen.findByRole('button', { name: 'Next' });
    await waitFor(() => expect(next).toBeEnabled());
    await user.click(next);
    await waitFor(() =>
      expect(listRequests.at(-1)?.searchParams.get('page')).toBe('2'),
    );
    const size = await screen.findByRole('spinbutton', { name: 'Page size' });
    await waitFor(() => expect(size).toBeEnabled());
    await user.clear(size);
    await user.type(size, '5');
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    await waitFor(() =>
      expect(
        Object.fromEntries(listRequests.at(-1)?.searchParams ?? []),
      ).toMatchObject({
        name: 'Workshop',
        page: '1',
        pageSize: '5',
      }),
    );

    await user.click(
      await screen.findByRole('button', { name: `Delete ${record.name}` }),
    );
    expect(screen.getByRole('dialog')).toHaveAccessibleName(
      `Confirm deletion for "${record.name}"`,
    );
    const confirm = screen.getByRole('button', {
      name: `Delete ${label.toLowerCase()}`,
    });
    await user.click(confirm);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      `Other entries reference this ${label.toLowerCase()}.`,
    );
    expect(screen.getByRole('dialog')).toBeVisible();
    expect(confirm).toBeEnabled();
    await user.click(confirm);
    expect(
      await screen.findByText(`No ${entityType} found for your search!`),
    ).toBeVisible();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(deletions).toBe(2);
    expect(
      screen.getByText(`${label} '${record.name}' deleted`),
    ).toBeInTheDocument();
  });

  it('denies non-admin users direct access and hides manager navigation', async () => {
    setCurrentUser(sessionUser(['Moderator']));
    vi.mocked(fetch).mockResolvedValue(json(false));
    const user = userEvent.setup();
    renderApp(`/admin/${entityType}`);
    expect(
      await screen.findByRole('heading', { name: 'Access denied' }),
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Open navigation' }));
    expect(
      screen.queryByRole('link', { name: `${label} Manager` }),
    ).not.toBeInTheDocument();
    expect(
      vi
        .mocked(fetch)
        .mock.calls.filter(
          ([input]) =>
            new URL(requestUrl(input)).pathname !== '/api/notifications/unread',
        ),
    ).toHaveLength(0);
  });

  it('redirects signed-out visitors to sign in with the manager return path', async () => {
    renderApp(`/admin/${entityType}`);
    await waitFor(() => expect(window.location.pathname).toBe('/signin'));
    expect(new URLSearchParams(window.location.search).get('redirectUrl')).toBe(
      `/admin/${entityType}`,
    );
    expect(fetch).not.toHaveBeenCalled();
  });
});
