import { act, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { page } from '@/testing/fixtures';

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
