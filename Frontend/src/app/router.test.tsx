import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Outlet } from 'react-router';
import { expect, it, vi } from 'vitest';
import { z } from 'zod';

import { RequireAuth } from '@/components/auth/require-auth';
import { AuthForm } from '@/features/auth/components/auth-form';
import { EntityDirectoryPage } from '@/components/entities/entity-directory';
import { guitarDefinition } from '@/features/guitars/components/guitar-definition';
import { GuitarForm } from '@/features/guitars/components/guitar-form';
import { UserHistory } from '@/features/users/components/user-history';
import { UserDirectory } from '@/features/users/components/user-directory';
import { request } from '@/lib/api-client';
import { queryClient } from '@/lib/react-query';
import { getSession, setCurrentUser } from '@/stores/session';
import {
  abortableResponse,
  guitar,
  guitarSpecificationInput,
  deferred,
  json,
  page,
  requestBody,
  requestUrl,
  revision,
  sessionUser,
  specificationOptions,
} from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import { AppProvider } from './provider';
import { AppRouter } from './router';
import BrandRoute from './routes/brands/brand';
import GuitarDirectoryRoute from './routes/guitars/guitars';
import GuitarRevisionRoute from './routes/guitars/revision';
import Shell from './routes/root';

it('opens guitars by maker and combines searchable maker filters without losing search or paging context', async () => {
  const brand = {
    id: 4,
    name: 'Workshop Brand',
    description: null,
    country: null,
  };
  const luthier = { id: 9, name: 'Independent Builder' };
  const brandTree = JSON.stringify({
    operator: 'and',
    items: [{ field: 'brandId', value: brand.id }],
  });
  const bothMakersTree = JSON.stringify({
    operator: 'and',
    items: [
      { field: 'brandId', value: brand.id },
      { field: 'luthierId', value: luthier.id },
    ],
  });
  const fetch = vi
    .mocked(globalThis.fetch)
    .mockImplementation((input, options) => {
      const url = new URL(requestUrl(input));
      const path = url.pathname.replace(/\/$/, '');
      if (path === '/api/brands/4') return Promise.resolve(json(brand));
      if (path === '/api/brands/lookup' && url.searchParams.get('id') === '4')
        return Promise.resolve(json([brand]));
      if (
        path === '/api/luthiers/lookup' &&
        (url.searchParams.get('name') === 'Independent' ||
          url.searchParams.get('id') === '9')
      ) {
        expect(new Headers(options?.headers).has('Authorization')).toBe(false);
        return Promise.resolve(json([luthier]));
      }
      const filters = url.searchParams.get('filters');
      if (
        path === '/api/guitars' &&
        (filters === brandTree || filters === bothMakersTree)
      ) {
        return Promise.resolve(
          page(
            [
              {
                ...guitar,
                name:
                  filters === bothMakersTree
                    ? 'Matching model'
                    : url.searchParams.has('name')
                      ? 'Searched model'
                      : 'Brand model',
              },
            ],
            Number(url.searchParams.get('page')),
            20,
            25,
          ),
        );
      }
      throw new Error(`Unexpected request: ${url}`);
    });

  setCurrentUser(sessionUser());
  const { router } = renderRoute(<p>Missing route</p>, '/brands/4', '*', [
    { path: '/brands/:id', element: <BrandRoute /> },
    { path: '/guitars', element: <GuitarDirectoryRoute /> },
  ]);
  const user = userEvent.setup();
  const makerLink = await screen.findByRole('link', {
    name: 'Guitars by this maker',
  });
  const brandNavigation = screen.getByRole('navigation', { name: 'Brand' });
  expect(
    within(brandNavigation).queryByRole('link', { name: 'SP Votes' }),
  ).not.toBeInTheDocument();
  expect(
    within(brandNavigation).queryByRole('link', { name: 'Reviews' }),
  ).not.toBeInTheDocument();
  await user.click(makerLink);
  expect(
    await screen.findByRole('link', { name: 'Brand model' }),
  ).toBeVisible();
  expect(
    await screen.findByRole('button', { name: 'Brand: Workshop Brand' }),
  ).toBeVisible();
  const name = screen.getByRole('textbox', { name: 'Name' });
  await user.type(name, 'model');
  await user.click(screen.getByRole('button', { name: 'Search' }));
  expect(
    await screen.findByRole('link', { name: 'Searched model' }),
  ).toBeVisible();
  await waitFor(() =>
    expect(new URLSearchParams(router.state.location.search).get('n')).toBe(
      'model',
    ),
  );
  const next = await screen.findByRole('button', { name: 'Next' });
  await waitFor(() => expect(next).toBeEnabled());
  await user.click(next);
  await waitFor(() =>
    expect(
      Object.fromEntries(new URLSearchParams(router.state.location.search)),
    ).toMatchObject({
      n: 'model',
      p: '2',
    }),
  );

  await user.click(screen.getByRole('button', { name: 'Luthier' }));
  const lookup = screen.getByRole('combobox', { name: 'Luthier' });
  expect(lookup).toHaveFocus();
  await user.keyboard('Independent{Enter}');
  const option = await screen.findByRole('option', {
    name: 'Independent Builder (#9)',
  });
  expect(new URLSearchParams(router.state.location.search).get('n')).toBe(
    'model',
  );
  await user.click(option);
  expect(
    Object.fromEntries(new URLSearchParams(router.state.location.search)),
  ).toMatchObject({ filters: brandTree, n: 'model', p: '2' });
  expect(screen.getByRole('link', { name: 'Searched model' })).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Search' }));
  expect(
    await screen.findByRole('link', { name: 'Matching model' }),
  ).toBeVisible();
  const applied = new URLSearchParams(router.state.location.search);
  expect(Object.fromEntries(applied)).toMatchObject({
    filters: bothMakersTree,
    n: 'model',
    p: '1',
  });
  expect(
    fetch.mock.calls.some(([input]) => {
      const url = new URL(requestUrl(input));
      return (
        url.searchParams.get('name') === 'model' &&
        url.searchParams.get('filters') === bothMakersTree
      );
    }),
  ).toBe(true);
  await user.click(
    screen.getByRole('button', { name: 'Clear luthier filter' }),
  );
  expect(screen.getByRole('button', { name: 'Luthier' })).toHaveFocus();
  expect(screen.getByRole('link', { name: 'Matching model' })).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Search' }));
  expect(
    await screen.findByRole('link', { name: 'Searched model' }),
  ).toBeVisible();
  expect(new URLSearchParams(router.state.location.search).get('filters')).toBe(
    brandTree,
  );
  await act(() => router.navigate(-1));
  expect(
    await screen.findByRole('link', { name: 'Matching model' }),
  ).toBeVisible();
  expect(
    await screen.findByRole('button', { name: 'Luthier: Independent Builder' }),
  ).toBeVisible();
});

it('requires a moderator to reload a stale decision before using the newly reviewed version', async () => {
  const proposal = { ...revision, parentRevisionId: 10 };
  let rowVersion = proposal.rowVersion;
  let diffVersion = rowVersion - 1;
  let rejected = false;
  const decisions: unknown[] = [];
  vi.mocked(globalThis.fetch).mockImplementation((input, options) => {
    const { pathname } = new URL(requestUrl(input));
    if (pathname === '/api/revisions/11/reject') {
      decisions.push(requestBody(options));
      if (decisions.length === 1) {
        rowVersion += 1;
        return Promise.resolve(json('The proposal changed.', 409));
      }
      rejected = true;
      return Promise.resolve(new Response(null, { status: 204 }));
    }
    if (pathname === '/api/guitars/revisions/11')
      return Promise.resolve(
        json({
          ...proposal,
          rowVersion,
          status: rejected ? 'Rejected' : 'Pending',
        }),
      );
    if (pathname === '/api/guitars/revisions/10')
      return Promise.resolve(
        json({ ...revision, id: 10, version: 1, status: 'Committed' }),
      );
    if (pathname === '/api/guitars/7/revisions/diff')
      return Promise.resolve(
        json({
          entityId: 7,
          rowVersion: diffVersion,
          changes: {
            id: { old: 10, new: 11 },
            version: { old: 1, new: null },
            createdAt: { old: revision.createdAt, new: proposal.createdAt },
            createdBy: { old: revision.createdBy, new: proposal.createdBy },
            comment: { old: revision.comment, new: proposal.comment },
          },
        }),
      );
    if (pathname.endsWith('/revision-statistics'))
      return Promise.resolve(
        json({
          createdAt: '2026-11-01T12:00:00Z',
          submitted: 1,
          pending: rejected ? 0 : 1,
          approved: 0,
          rejected: rejected ? 1 : 0,
        }),
      );
    throw new Error(`Unexpected request: ${pathname}`);
  });
  setCurrentUser(sessionUser(['Admin']));
  renderRoute(
    <GuitarRevisionRoute />,
    '/guitars/7/revisions/11',
    '/guitars/:id/revisions/:revisionId1',
  );
  const user = userEvent.setup();
  expect(
    await screen.findByText(
      /revision changed while the comparison was loading/,
    ),
  ).toBeVisible();
  expect(
    screen.getByRole('button', { name: 'Approve revision' }),
  ).toBeDisabled();
  expect(
    screen.getByRole('button', { name: 'Reject revision' }),
  ).toBeDisabled();
  diffVersion = rowVersion;
  await user.click(screen.getByRole('button', { name: 'Reload review' }));
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: 'Reject revision' }),
    ).toBeEnabled(),
  );
  await user.click(screen.getByRole('button', { name: 'Reject revision' }));
  await user.click(screen.getByRole('button', { name: 'Confirm rejection' }));
  expect(
    await screen.findByText(/Reload and review its current contents/),
  ).toBeVisible();
  expect(
    screen.getByRole('button', { name: 'Confirm rejection' }),
  ).toBeDisabled();
  expect(decisions).toEqual([{ rowVersion: proposal.rowVersion }]);
  diffVersion = rowVersion;
  await user.click(screen.getByRole('button', { name: 'Reload review' }));
  const reject = await screen.findByRole('button', { name: 'Reject revision' });
  await waitFor(() => expect(reject).toBeEnabled());
  await user.click(reject);
  await user.click(screen.getByRole('button', { name: 'Confirm rejection' }));
  expect(
    await screen.findByText(
      'This revision is rejected and cannot be moderated.',
    ),
  ).toBeVisible();
  expect(decisions).toEqual([
    { rowVersion: proposal.rowVersion },
    { rowVersion },
  ]);
});

it('home resolves to the real guitar directory and an unknown route renders the real not-found page', async () => {
  vi.mocked(fetch).mockResolvedValue(page([]));
  render(
    <AppProvider>
      <AppRouter />
    </AppProvider>,
  );
  expect(await screen.findByText('No guitars found.')).toBeVisible();
  expect(window.location.pathname).toBe('/guitars');
  act(() => {
    window.history.pushState(null, '', '/not-an-application-route');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await waitFor(() =>
    expect(screen.getByRole('heading', { name: 'Not Found' })).toBeVisible(),
  );
});

it('a rejected session returns to sign-in without a persistent banner and preserves the intended editor', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  setCurrentUser(sessionUser());
  queryClient.setQueryData(['private-draft'], 'private draft');
  vi.mocked(fetch).mockResolvedValue(json('Unauthorized', 401));
  const destination = '/guitars/7/edit?mode=content#description';
  const { router } = renderRoute(<p>Missing route</p>, destination, '*', [
    {
      element: (
        <AppProvider>
          <Outlet />
        </AppProvider>
      ),
      children: [
        {
          element: <RequireAuth />,
          children: [
            { path: '/guitars/:id/edit', element: <p>Protected editor</p> },
          ],
        },
        { path: '/signin', element: <AuthForm mode="login" /> },
      ],
    },
  ]);
  expect(screen.getByText('Protected editor')).toBeVisible();
  await act(async () => {
    await expect(request('account/checkAuth', z.unknown())).rejects.toThrow(
      'Unauthorized',
    );
  });
  expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeVisible();
  expect(
    new URLSearchParams(router.state.location.search).get('redirectUrl'),
  ).toBe(destination);
  expect(getSession().user).toBeNull();
  expect(localStorage.getItem('user')).toBe('{"signInAgainFor":1}');
  expect(queryClient.getQueryData(['private-draft'])).toBeUndefined();
  expect(screen.queryByText('Protected editor')).not.toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent('Unauthorized');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('switching directory entities cancels the pending page and does not show another entity’s records', async () => {
  const usersPage = deferred<Response>();
  const guitarsPage = deferred<Response>();
  let usersSignal: AbortSignal | null | undefined;
  vi.mocked(fetch).mockImplementation((input, options) => {
    const url = new URL(requestUrl(input));
    if (url.pathname.replace(/\/$/, '') === '/api/guitars')
      return guitarsPage.promise;
    if (url.searchParams.get('page') === '2') {
      usersSignal = options?.signal;
      return abortableResponse(usersPage.promise, usersSignal);
    }
    return Promise.resolve(
      page([{ id: 1, username: 'Directory member' }], 1, 20, 21),
    );
  });
  const user = userEvent.setup();
  renderRoute(<p>Missing route</p>, '/users?p=1', '*', [
    {
      element: <Shell />,
      children: [
        { path: '/users', element: <UserDirectory /> },
        {
          path: '/guitars',
          element: <EntityDirectoryPage entity={guitarDefinition} />,
        },
      ],
    },
  ]);
  await screen.findByRole('link', { name: 'Directory member' });
  await user.click(screen.getByRole('button', { name: 'Next' }));
  expect(screen.getByRole('link', { name: 'Directory member' })).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Open navigation' }));
  await user.click(screen.getByRole('link', { name: 'Guitars' }));
  await waitFor(() => expect(usersSignal?.aborted).toBe(true));
  expect(screen.getByRole('heading', { name: 'Guitars' })).toBeVisible();
  expect(screen.getByRole('status')).toHaveTextContent(/Loading/);
  expect(
    screen.queryByRole('link', { name: 'Directory member' }),
  ).not.toBeInTheDocument();
  await act(async () => {
    usersPage.resolve(page([{ id: 2, username: 'Late member' }], 2, 20, 21));
    await usersPage.promise;
    guitarsPage.resolve(page([guitar], 1, 20, 1));
    await guitarsPage.promise;
  });
  expect(
    await screen.findByRole('link', { name: 'Test guitar' }),
  ).toBeVisible();
  expect(screen.getByText('1-1 of 1')).toBeVisible();
  expect(
    screen.queryByRole('link', { name: 'Late member' }),
  ).not.toBeInTheDocument();
});

it('submitting an edit refreshes active revision history without publishing the proposed guitar name', async () => {
  setCurrentUser(sessionUser());
  queryClient.setQueryData(['guitar-specifications'], specificationOptions);
  const proposal = {
    ...revision,
    name: 'Proposed guitar name',
    comment: 'Explain the change',
    parentRevisionId: 10,
  };
  let submitted = false;
  const fetch = vi
    .mocked(globalThis.fetch)
    .mockImplementation((input, options) => {
      const url = new URL(requestUrl(input));
      if (
        url.pathname === '/api/guitars/7/create-revision' &&
        options?.method === 'POST'
      ) {
        submitted = true;
        return Promise.resolve(json(proposal));
      }
      if ((options?.method ?? 'GET') === 'GET') {
        if (url.pathname.replace(/\/$/, '') === '/api/guitars')
          return Promise.resolve(page([guitar]));
        if (url.pathname === '/api/users/1/revisions')
          return Promise.resolve(
            page(
              submitted
                ? [
                    {
                      ...proposal,
                      entityId: 7,
                      entityType: 'Guitar',
                      entityName: proposal.name,
                    },
                  ]
                : [],
            ),
          );
      }
      throw new Error(
        `Unexpected request: ${options?.method ?? 'GET'} ${url.pathname}`,
      );
    });
  const directory = renderRoute(
    <EntityDirectoryPage entity={guitarDefinition} />,
    '/guitars',
    '/guitars',
  );
  expect(
    await within(directory.container).findByRole('link', {
      name: 'Test guitar',
    }),
  ).toBeVisible();
  const history = renderRoute(
    <p>Missing route</p>,
    '/users/Author/revisions',
    '*',
    [
      {
        path: '/users/:username',
        element: <Outlet context={{ id: 1, username: 'Author' }} />,
        children: [
          {
            path: 'revisions',
            element: <UserHistory contributions={false} />,
          },
        ],
      },
    ],
  );
  expect(
    await within(history.container).findByText('No revisions found!'),
  ).toBeVisible();
  const editor = renderRoute(
    <GuitarForm
      mode="edit"
      id={7}
      initial={guitar}
      reload={vi.fn()}
      reloading={false}
    />,
    '/editor',
    '/editor',
    [
      {
        path: '/guitars/7/revisions/11',
        element: <p>Update revision destination</p>,
      },
    ],
  );
  const form = within(editor.container);
  const user = userEvent.setup();
  expect(form.getByRole('button', { name: 'Edit guitar' })).toBeDisabled();
  await user.clear(form.getByRole('textbox', { name: 'Name' }));
  await user.paste(proposal.name);
  await user.click(form.getByRole('textbox', { name: 'Edit summary' }));
  await user.paste(proposal.comment);
  await user.click(form.getByRole('button', { name: 'Edit guitar' }));
  expect(await form.findByText('Update revision destination')).toBeVisible();
  const mutation = fetch.mock.calls.find(
    ([, options]) => options?.method === 'POST',
  );
  expect(requestBody(mutation?.[1])).toEqual({
    ...guitarSpecificationInput,
    name: proposal.name,
    description: 'Original paragraph',
    comment: proposal.comment,
    countryId: null,
    brandId: null,
    luthierId: null,
  });
  expect(
    await within(history.container).findByRole('link', { name: 'r11' }),
  ).toHaveAttribute('href', '/guitars/7/revisions/11/10');
  expect(within(history.container).getByText(proposal.name)).toBeVisible();
  expect(
    within(directory.container).getByRole('link', { name: 'Test guitar' }),
  ).toBeVisible();
  expect(
    within(directory.container).queryByRole('link', { name: proposal.name }),
  ).not.toBeInTheDocument();
});
