import { screen, waitFor } from '@testing-library/react';
import { Outlet } from 'react-router';
import { describe, expect, it } from 'vitest';

import { setCurrentUser } from '@/stores/session';
import { sessionUser } from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import { RequireAdmin } from './require-admin';
import { RequireAuth } from './require-auth';

describe('application route guards', () => {
  it('preserves the full intended location for anonymous protected access', async () => {
    const { router } = renderRoute(
      <Outlet />,
      '/guitars/7/edit?mode=content#description',
      '/',
      [
        {
          element: <RequireAuth />,
          children: [
            { path: '/guitars/:id/edit', element: <p>Protected editor</p> },
          ],
        },
        { path: '/signin', element: <p>Sign-in destination</p> },
      ],
    );
    await screen.findByText('Sign-in destination');
    expect(
      new URLSearchParams(router.state.location.search).get('redirectUrl'),
    ).toBe('/guitars/7/edit?mode=content#description');
    expect(screen.queryByText('Protected editor')).not.toBeInTheDocument();
  });

  it.each([{ roles: [] }, { roles: ['Moderator'] }])(
    'a non-admin cannot render admin-only content with roles $roles',
    async ({ roles }) => {
      setCurrentUser(sessionUser(roles));
      renderRoute(<Outlet />, '/admin/users', '/', [
        {
          element: <RequireAdmin />,
          children: [{ path: '/admin/users', element: <p>Admin content</p> }],
        },
      ]);
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Access denied',
      );
      expect(screen.queryByText('Admin content')).not.toBeInTheDocument();
    },
  );

  it('an Admin can render admin content without having Moderator permissions', async () => {
    setCurrentUser(sessionUser(['Admin']));
    renderRoute(<Outlet />, '/admin/users', '/', [
      {
        element: <RequireAdmin />,
        children: [{ path: '/admin/users', element: <p>Admin content</p> }],
      },
    ]);
    await waitFor(() =>
      expect(screen.getByText('Admin content')).toBeVisible(),
    );
  });
});
