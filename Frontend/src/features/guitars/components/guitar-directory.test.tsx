import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { deferred, guitar, json, page, requestUrl } from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import { GuitarDetails } from './guitar-details';
import { GuitarDirectory } from './guitar-directory';

describe('catalog directory navigation', () => {
  it('renders names, brands and luthiers with explicit unassigned cells from one page request', async () => {
    const fetch = vi.mocked(globalThis.fetch).mockResolvedValue(
      page([
        {
          ...guitar,
          name: 'Assigned model',
          brand: { id: 4, name: 'Workshop Brand' },
          luthier: { id: 9, name: 'Independent Builder' },
        },
        { ...guitar, id: 8, name: 'Unassigned model' },
      ]),
    );
    renderRoute(<GuitarDirectory />);
    const assigned = await screen.findByRole('row', {
      name: 'Assigned model Workshop Brand Independent Builder',
    });
    const table = screen.getByRole('table');
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((heading) => heading.textContent),
    ).toEqual(['Name', 'Brand', 'Luthier']);
    expect(
      within(assigned)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual(['Assigned model', 'Workshop Brand', 'Independent Builder']);
    expect(within(assigned).getAllByRole('link')).toHaveLength(1);
    expect(within(assigned).getByRole('link')).toHaveAttribute(
      'href',
      '/guitars/7',
    );
    const unassigned = screen.getByRole('row', {
      name: 'Unassigned model \u2014 \u2014',
    });
    expect(
      within(unassigned)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual(['Unassigned model', '\u2014', '\u2014']);
    expect(fetch).toHaveBeenCalledOnce();
    expect(new URL(requestUrl(fetch.mock.calls[0]?.[0])).pathname).toBe(
      '/api/guitars/',
    );
  });

  it('reports an incompatible old response instead of claiming its missing brand is unassigned', async () => {
    vi.mocked(fetch).mockResolvedValue(
      page([
        {
          id: guitar.id,
          name: guitar.name,
          description: guitar.description,
          luthier: guitar.luthier,
          country: guitar.country,
        },
      ]),
    );
    renderRoute(<GuitarDirectory />);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'GuitarDB returned an unexpected response.',
    );
    expect(screen.getByRole('button', { name: 'Try again' })).toBeVisible();
  });

  it('applies filters, resets paging and retains applied URL state through details and back/forward', async () => {
    const original = { ...guitar, name: 'Original guitar' };
    const filtered = { ...guitar, id: 8, name: 'Applied guitar' };
    const catalog = [
      ...Array.from({ length: 5 }, (_, index) => ({
        ...guitar,
        id: index + 1,
        name: `Original guitar ${index + 1}`,
      })),
      original,
      filtered,
    ];
    const fetch = vi.mocked(globalThis.fetch).mockImplementation((input) => {
      const url = new URL(requestUrl(input));
      if (url.pathname === '/api/guitars/8')
        return Promise.resolve(json(filtered));
      if (url.pathname.replace(/\/$/, '') !== '/api/guitars')
        throw new Error(`Unexpected request: ${url.pathname}`);
      const name = url.searchParams.get('name') ?? '';
      const matches = catalog.filter((item) => item.name.includes(name));
      const currentPage = Number(url.searchParams.get('page'));
      const pageSize = Number(url.searchParams.get('pageSize'));
      return Promise.resolve(
        page(
          matches.slice((currentPage - 1) * pageSize, currentPage * pageSize),
          currentPage,
          pageSize,
          matches.length,
        ),
      );
    });
    const user = userEvent.setup();
    const { router } = renderRoute(
      <GuitarDirectory />,
      '/guitars?p=2&s=5&n=Original',
      '/guitars',
      [{ path: '/guitars/:id', element: <GuitarDetails /> }],
    );
    await screen.findByRole('link', { name: 'Original guitar' });
    expect(
      new URL(requestUrl(fetch.mock.calls[0]?.[0])).searchParams.get('name'),
    ).toBe('Original');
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
    const link = await screen.findByRole('link', { name: 'Applied guitar' });
    expect(
      screen.queryByRole('link', { name: 'Original guitar' }),
    ).not.toBeInTheDocument();
    expect(
      new URL(requestUrl(fetch.mock.calls.at(-1)?.[0])).searchParams.get(
        'name',
      ),
    ).toBe('Applied');
    await user.click(link);
    await screen.findByRole('heading', { name: 'Applied guitar' });
    expect(screen.getByRole('link', { name: 'All Guitars' })).toHaveAttribute(
      'href',
      applied,
    );
    await user.click(screen.getByRole('link', { name: 'All Guitars' }));
    expect(await screen.findByRole('textbox', { name: 'Name' })).toHaveValue(
      'Applied',
    );
    await act(() => router.navigate(-1));
    await screen.findByRole('heading', { name: 'Applied guitar' });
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
