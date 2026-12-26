import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { renderRoute } from '@/testing/render';

import { AppNavigation } from './app-navigation';

it.each([false, true])(
  'offers definition management only to administrators (%s)',
  async (admin) => {
    const user = userEvent.setup();
    const { router } = renderRoute(
      <AppNavigation
        username="Editor"
        isAdmin={admin}
        isModerator
        onSignOut={vi.fn()}
      />,
      '/guitars',
      '*',
      [
        { path: '/admin/materials', element: <h1>Material manager</h1> },
        {
          path: '/admin/material-construction-grades',
          element: <h1>Grade manager</h1>,
        },
      ],
    );
    await user.click(screen.getByRole('button', { name: 'Open navigation' }));
    const navigation = within(
      screen.getByRole('navigation', { name: 'Main navigation' }),
    );
    for (const [name, path] of [
      ['Materials', '/admin/materials'],
      ['Construction / Grade', '/admin/material-construction-grades'],
      ['Tutorial tags', '/admin/tutorial-tags'],
    ] as const) {
      const links = navigation.queryAllByRole('link', { name });
      expect(links).toHaveLength(admin ? 1 : 0);
      if (admin) expect(links[0]).toHaveAttribute('href', path);
    }
    if (admin) {
      await user.click(navigation.getByRole('link', { name: 'Materials' }));
      expect(
        await screen.findByRole('heading', { name: 'Material manager' }),
      ).toBeVisible();
      expect(router.state.location.pathname).toBe('/admin/materials');
    }
  },
);
