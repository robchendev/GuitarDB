import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Outlet } from 'react-router';
import { expect, it, vi } from 'vitest';
import { z } from 'zod';

import { RequireAuth } from '@/components/auth/require-auth';
import { AuthForm } from '@/features/auth/components/auth-form';
import { GuitarDirectory } from '@/features/guitars/components/guitar-directory';
import { GuitarForm } from '@/features/guitars/components/guitar-form';
import { UserHistory } from '@/features/users/components/user-history';
import { request } from '@/lib/api-client';
import { queryClient } from '@/lib/react-query';
import { getSession, setCurrentUser } from '@/stores/session';
import {
  guitar,
  json,
  page,
  requestBody,
  requestUrl,
  revision,
  sessionUser,
} from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import { AppProvider } from './provider';
import { AppRouter } from './router';

it('home resolves to the real catalog and an unknown route renders the real not-found page', async () => {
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
  expect(localStorage.getItem('user')).toBeNull();
  expect(queryClient.getQueryData(['private-draft'])).toBeUndefined();
  expect(screen.queryByText('Protected editor')).not.toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent('Unauthorized');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('submitting an edit refreshes active revision history without publishing the proposed catalog name', async () => {
  setCurrentUser(sessionUser());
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
  const directory = renderRoute(<GuitarDirectory />, '/guitars', '/guitars');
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
  await user.type(form.getByRole('textbox', { name: 'Name' }), proposal.name);
  await user.type(
    form.getByRole('textbox', { name: /Comment/ }),
    proposal.comment,
  );
  await user.click(form.getByRole('button', { name: 'Edit guitar' }));
  expect(await form.findByText('Update revision destination')).toBeVisible();
  const mutation = fetch.mock.calls.find(
    ([, options]) => options?.method === 'POST',
  );
  expect(requestBody(mutation?.[1])).toEqual({
    name: proposal.name,
    description: 'Original paragraph',
    comment: proposal.comment,
    countryId: null,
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
