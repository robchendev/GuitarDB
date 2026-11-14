import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { deferred, page, requestUrl } from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import { UserDirectory } from './user-directory';

const members = (first: number) =>
  Array.from({ length: 20 }, (_, offset) => ({
    id: first + offset,
    username: `Member-${first + offset}`,
  }));

function abortable(
  promise: Promise<Response>,
  signal: AbortSignal | null | undefined,
) {
  return new Promise<Response>((resolve, reject) => {
    signal?.addEventListener(
      'abort',
      () => reject(new DOMException('Aborted', 'AbortError')),
      { once: true },
    );
    void promise.then(resolve, reject);
  });
}

it('keeps the displayed page honest while the next page loads, then updates records and modal-jump focus', async () => {
  const first = deferred<Response>();
  const next = deferred<Response>();
  const fetch = vi
    .mocked(globalThis.fetch)
    .mockImplementation((input, options) => {
      const number = Number(
        new URL(requestUrl(input)).searchParams.get('page'),
      );
      return number === 1
        ? first.promise
        : number === 2
          ? abortable(next.promise, options?.signal)
          : Promise.resolve(
              page(members((number - 1) * 20 + 1), number, 20, 200),
            );
    });
  const user = userEvent.setup();
  const { router } = renderRoute(<UserDirectory />, '/users?p=1', '/users');
  const initialPager = screen.getByRole('group', { name: 'Pagination' });
  expect(initialPager).toHaveAttribute('aria-busy', 'true');
  expect(within(initialPager).getByRole('status')).toHaveTextContent(
    'Loading pages',
  );
  expect(within(initialPager).queryByRole('button')).not.toBeInTheDocument();
  await act(async () => {
    first.resolve(page(members(1), 1, 20, 200));
    await first.promise;
  });
  await screen.findByRole('link', { name: 'Member-1' });
  const pager = screen.getByRole('group', { name: 'Pagination' });
  const labels = () =>
    within(pager)
      .getAllByRole('button')
      .map((button) => button.getAttribute('aria-label') ?? button.textContent);
  const initialControls = labels();
  await user.click(within(pager).getByRole('button', { name: 'Next' }));
  expect(router.state.location.search).toBe('?p=2');
  expect(screen.getByRole('link', { name: 'Member-1' })).toBeVisible();
  expect(screen.getByText('1-20 of 200')).toBeVisible();
  expect(labels()).toEqual(initialControls);
  expect(within(pager).getByRole('button', { name: 'Page 1' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  expect(within(pager).getByRole('button', { name: 'Next' })).toBeDisabled();
  expect(pager).toHaveAttribute('aria-busy', 'true');
  expect(
    screen.getByRole('region', { name: 'User Directory results' }),
  ).toHaveAttribute('aria-busy', 'true');
  await act(async () => {
    next.resolve(page(members(21), 2, 20, 200));
    await next.promise;
  });
  expect(await screen.findByRole('link', { name: 'Member-21' })).toBeVisible();
  expect(
    screen.queryByRole('link', { name: 'Member-1' }),
  ).not.toBeInTheDocument();
  expect(screen.getByText('21-40 of 200')).toBeVisible();
  expect(within(pager).getByRole('button', { name: 'Page 2' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  expect(fetch).toHaveBeenCalledTimes(2);
  await user.click(within(pager).getByRole('button', { name: /Jump to page/ }));
  const dialog = screen.getByRole('dialog', { name: 'Go to page' });
  await user.type(
    within(dialog).getByRole('textbox', { name: 'Page number' }),
    '3{Enter}',
  );
  expect(await screen.findByRole('link', { name: 'Member-41' })).toBeVisible();
  await waitFor(() =>
    expect(within(pager).getByRole('button', { name: 'Page 3' })).toHaveFocus(),
  );
  expect(router.state.location.search).toBe('?p=3');
  expect(screen.getByText('41-60 of 200')).toBeVisible();
  expect(fetch).toHaveBeenCalledTimes(3);
});

it.each(['filter', 'page size'] as const)(
  'drops previous records for a changed %s and ignores the old page response',
  async (change) => {
    const oldPage = deferred<Response>();
    const filtered = deferred<Response>();
    let oldSignal: AbortSignal | null | undefined;
    vi.mocked(fetch).mockImplementation((input, options) => {
      const url = new URL(requestUrl(input));
      if (
        url.searchParams.get('username') === 'Missing' ||
        url.searchParams.get('pageSize') === '5'
      )
        return abortable(filtered.promise, options?.signal);
      if (url.searchParams.get('page') === '2') {
        oldSignal = options?.signal;
        return abortable(oldPage.promise, oldSignal);
      }
      return Promise.resolve(page(members(1), 1, 20, 200));
    });
    const user = userEvent.setup();
    const { router } = renderRoute(<UserDirectory />, '/users?p=1', '/users');
    await screen.findByRole('link', { name: 'Member-1' });
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('link', { name: 'Member-1' })).toBeVisible();
    if (change === 'filter') {
      await user.type(
        screen.getByRole('textbox', { name: 'Username' }),
        'Missing',
      );
      await user.click(screen.getByRole('button', { name: 'Search' }));
      await waitFor(() =>
        expect(new URLSearchParams(router.state.location.search).get('u')).toBe(
          'Missing',
        ),
      );
    } else {
      await act(() => router.navigate('/users?p=1&s=5'));
    }
    await waitFor(() => expect(oldSignal?.aborted).toBe(true));
    expect(
      screen.queryByRole('link', { name: 'Member-1' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText('1-20 of 200')).not.toBeInTheDocument();
    await act(async () => {
      oldPage.resolve(page(members(21), 2, 20, 200));
      await oldPage.promise;
    });
    expect(
      screen.queryByRole('link', { name: 'Member-21' }),
    ).not.toBeInTheDocument();
    await act(async () => {
      filtered.resolve(
        change === 'filter'
          ? page([], 1, 20, 0)
          : page(members(1).slice(0, 5), 1, 5, 200),
      );
      await filtered.promise;
    });
    if (change === 'filter') {
      expect(
        await screen.findByText('No users found for your search!'),
      ).toBeVisible();
      expect(screen.getByText('0-0 of 0')).toBeVisible();
      expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
      expect(
        screen.queryByRole('button', { name: 'Page 1' }),
      ).not.toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: 'Username' })).toHaveValue(
        'Missing',
      );
    } else {
      expect(
        await screen.findByRole('link', { name: 'Member-1' }),
      ).toBeVisible();
      expect(
        screen.queryByRole('link', { name: 'Member-6' }),
      ).not.toBeInTheDocument();
      expect(screen.getByText('1-5 of 200')).toBeVisible();
      expect(screen.getByRole('button', { name: 'Page 40' })).toBeVisible();
      expect(new URLSearchParams(router.state.location.search).get('s')).toBe(
        '5',
      );
    }
    expect(new URLSearchParams(router.state.location.search).get('p')).toBe(
      '1',
    );
  },
);
