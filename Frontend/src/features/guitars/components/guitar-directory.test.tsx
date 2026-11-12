import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { deferred, guitar, json, page, requestUrl } from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import { GuitarDetails } from './guitar-details';
import { GuitarDirectory } from './guitar-directory';

describe('catalog directory navigation', () => {
  it('applies filters, resets paging and retains applied URL state through details and back/forward', async () => {
    const fetch = vi.mocked(globalThis.fetch).mockImplementation((input) => {
      const url = new URL(requestUrl(input));
      if (url.pathname === '/api/guitars/7')
        return Promise.resolve(json(guitar));
      return Promise.resolve(
        page(
          [guitar],
          Number(url.searchParams.get('page')),
          Number(url.searchParams.get('pageSize')),
          100,
        ),
      );
    });
    const user = userEvent.setup();
    const { router } = renderRoute(
      <GuitarDirectory />,
      '/guitars?p=3&s=5&n=Original',
      '/guitars',
      [{ path: '/guitars/:id', element: <GuitarDetails /> }],
    );
    await screen.findByRole('link', { name: 'Test guitar' });
    const search = screen.getByRole('textbox', { name: 'Name' });
    await user.clear(search);
    await user.type(search, 'Applied');
    expect(fetch).toHaveBeenCalledOnce();
    await user.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() =>
      expect(router.state.location.search).toContain('n=Applied'),
    );
    const applied =
      router.state.location.pathname + router.state.location.search;
    expect(new URLSearchParams(router.state.location.search).get('p')).toBe(
      '1',
    );
    expect(new URLSearchParams(router.state.location.search).get('s')).toBe(
      '20',
    );
    await waitFor(() => expect(search).not.toBeInTheDocument());
    await waitFor(() =>
      expect(screen.queryByRole('status')).not.toBeInTheDocument(),
    );
    const link = await screen.findByRole('link', { name: 'Test guitar' });
    await user.click(link);
    await screen.findByRole('heading', { name: 'Test guitar' });
    expect(screen.getByRole('link', { name: 'All Guitars' })).toHaveAttribute(
      'href',
      applied,
    );
    await user.click(screen.getByRole('link', { name: 'All Guitars' }));
    expect(await screen.findByRole('textbox', { name: 'Name' })).toHaveValue(
      'Applied',
    );
    await act(() => router.navigate(-1));
    await screen.findByRole('heading', { name: 'Test guitar' });
    await act(() => router.navigate(-1));
    expect(await screen.findByRole('textbox', { name: 'Name' })).toHaveValue(
      'Applied',
    );
    await act(() => router.navigate(-1));
    expect(await screen.findByRole('textbox', { name: 'Name' })).toHaveValue(
      'Original',
    );
    await act(() => router.navigate(1));
    expect(await screen.findByRole('textbox', { name: 'Name' })).toHaveValue(
      'Applied',
    );
  });

  it('shows loading, actionable failure, retry and an empty result without stuck feedback', async () => {
    const pending = deferred<Response>();
    const fetch = vi
      .mocked(globalThis.fetch)
      .mockReturnValueOnce(pending.promise);
    const user = userEvent.setup();
    renderRoute(<GuitarDirectory />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading guitars');
    pending.resolve(json('Search service unavailable', 503));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Something went wrong on the server',
    );
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    fetch.mockResolvedValue(page([]));
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('No guitars found.')).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('refuses oversized URL filters before requesting data', () => {
    renderRoute(<GuitarDirectory />, `/guitars?n=${'n'.repeat(101)}`);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Name cannot be more than 100 characters',
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each(['/guitars/not-an-id', '/guitars/7'])(
    'renders a missing resource with a usable return link %s',
    async (path) => {
      vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 404 }));
      renderRoute(<GuitarDetails />, path, '/guitars/:id');
      expect(
        await screen.findByRole('heading', { name: 'Guitar Not Found' }),
      ).toBeVisible();
      expect(screen.getByRole('link', { name: 'All Guitars' })).toHaveAttribute(
        'href',
        '/guitars',
      );
    },
  );
});
