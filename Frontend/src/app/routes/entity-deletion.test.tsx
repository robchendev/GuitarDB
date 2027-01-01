import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { setCurrentUser } from '@/stores/session';
import { json, page, requestUrl, sessionUser } from '@/testing/fixtures';

import { AppProvider } from '../provider';
import { AppRouter } from '../router';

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
  {
    label: 'Brand',
    resource: 'brands',
    details: { country: null, hasGuitars: false, websites: [] },
  },
  {
    label: 'Luthier',
    resource: 'luthiers',
    details: { country: null, websites: [] },
  },
  {
    label: 'Guitarist',
    resource: 'guitarists',
    details: {
      country: null,
      gender: null,
      websites: [],
      platforms: [],
      guitars: [],
      brands: [],
      luthiers: [],
    },
  },
  {
    label: 'Pickup',
    resource: 'pickups',
    details: {
      brand: null,
      sensingTechnologies: null,
      magneticCoilConstruction: null,
      powerRequirement: null,
    },
  },
  {
    label: 'String set',
    resource: 'string-sets',
    details: { brand: null, wrapMaterial: '', gauge: '' },
  },
  {
    label: 'Tuner machine head',
    resource: 'tuner-machine-heads',
    details: { brand: null },
  },
])('$label detail deletion', ({ label, resource, details }) => {
  it('shows a deletion conflict and returns to the directory after a successful retry', async () => {
    const admin = sessionUser(['Admin']);
    setCurrentUser(admin);
    const record = {
      id: 7,
      name: `Workshop ${label}`,
      description: null,
      ...details,
    };
    let deletions = 0;
    vi.mocked(fetch).mockImplementation((input, options) => {
      const url = new URL(requestUrl(input));
      if (url.pathname === '/api/notifications/unread')
        return Promise.resolve(json(false));
      if (url.pathname.startsWith('/api/moderation/entities/'))
        return Promise.resolve(json({ isLocked: false, rowVersion: 1 }));
      if (url.pathname === `/api/${resource}/7`) {
        if (options?.method === 'DELETE') {
          expect(new Headers(options.headers).get('Authorization')).toBe(
            `Bearer ${admin.token}`,
          );
          deletions += 1;
          return Promise.resolve(
            deletions === 1
              ? json('Other entries reference this entity.', 409)
              : json(null),
          );
        }
        return Promise.resolve(
          deletions === 2 ? json('Not found', 404) : json(record),
        );
      }
      if (url.pathname.replace(/\/$/, '') === `/api/${resource}`)
        return Promise.resolve(page(deletions === 2 ? [] : [record]));
      throw new Error(`Unexpected request: ${options?.method ?? 'GET'} ${url}`);
    });
    const user = userEvent.setup();
    renderApp(`/${resource}/7`);
    await user.click(await screen.findByRole('button', { name: 'Delete' }));
    const confirm = screen.getByRole('button', {
      name: `Delete ${label.toLowerCase()}`,
    });
    await user.click(confirm);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Other entries reference this entity.',
    );
    expect(screen.getByRole('dialog')).toBeVisible();
    await user.click(confirm);
    await waitFor(() => expect(window.location.pathname).toBe(`/${resource}`));
    expect(
      await screen.findByText(`No ${resource.replaceAll('-', ' ')} found.`),
    ).toBeVisible();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(deletions).toBe(2);
  });

  it.each([{ roles: [] }, { roles: ['Moderator'] }])(
    'does not offer deletion to roles $roles',
    async ({ roles }) => {
      if (roles.length) setCurrentUser(sessionUser(roles));
      const record = {
        id: 7,
        name: `Workshop ${label}`,
        description: null,
        ...details,
      };
      vi.mocked(fetch).mockImplementation((input) => {
        const path = new URL(requestUrl(input)).pathname;
        if (path === '/api/notifications/unread')
          return Promise.resolve(json(false));
        if (path.startsWith('/api/moderation/entities/'))
          return Promise.resolve(json({ isLocked: false, rowVersion: 1 }));
        if (path === `/api/${resource}/7`) return Promise.resolve(json(record));
        throw new Error(`Unexpected request: ${path}`);
      });
      renderApp(`/${resource}/7`);
      expect(
        await screen.findByRole('heading', { name: record.name }),
      ).toBeVisible();
      expect(
        screen.queryByRole('button', { name: 'Delete' }),
      ).not.toBeInTheDocument();
    },
  );
});

it.each(['guitars', 'brands', 'luthiers', 'guitarists'])(
  'returns Not Found for removed /admin/%s manager',
  async (resource) => {
    setCurrentUser(sessionUser(['Admin']));
    vi.mocked(fetch).mockResolvedValue(json(false));
    renderApp(`/admin/${resource}`);
    expect(
      await screen.findByRole('heading', { name: /not found/i }),
    ).toBeVisible();
  },
);
