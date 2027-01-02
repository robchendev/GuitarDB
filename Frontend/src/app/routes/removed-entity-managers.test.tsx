import { act, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { setCurrentUser } from '@/stores/session';
import { json, sessionUser } from '@/testing/fixtures';

import { AppProvider } from '../provider';
import { AppRouter } from '../router';

function renderApp(path: string) {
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
